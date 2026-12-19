using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

// Only a canonical guest origin and either a personal invitation, a group
// request, or an empty rejoin are accepted from the local main window.
internal sealed class TableLaunch {
    internal readonly string Origin;
    internal readonly string Start;
    internal TableLaunch(string origin, string start) { Origin = origin; Start = start; }

    internal static TableLaunch Parse(string raw, string local) {
        if (String.IsNullOrEmpty(raw) || raw.Length > 1200) return null;
        var json = new JavaScriptSerializer { MaxJsonLength = 1200, RecursionLimit = 3 };
        Dictionary<string, object> values;
        try { values = json.Deserialize<Dictionary<string,object>>(raw); }
        catch (ArgumentException) { return null; }
        catch (InvalidOperationException) { return null; }
        object target, token, pin, name;
        if (values == null || !values.TryGetValue("origin",out target) || !(target is string)) return null;
        var origin = (string)target;
        Uri uri;
        if (origin == local || origin.Length > 275 ||
            !Regex.IsMatch(origin, @"\Ahttps?://[a-z0-9.-]+(?::[1-9]\d{0,4})?\z") ||
            !Uri.TryCreate(origin,UriKind.Absolute,out uri) || uri.AbsoluteUri != origin + "/" ||
            uri.UserInfo.Length != 0 || uri.Host.Length > 253 || uri.Port == 0) return null;
        if (uri.Scheme == "https") {
            if (uri.HostNameType != UriHostNameType.Dns || !Regex.IsMatch(uri.Host,
                @"\A(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?\z")) return null;
        } else if (uri.HostNameType != UriHostNameType.IPv4 || uri.IsDefaultPort ||
            !Regex.IsMatch(uri.Host, @"\A(?:127\.0\.0\.1\z|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)"))
            return null;
        if (values.Count == 1) return new TableLaunch(origin,"{}");
        if (values.Count == 2 && values.TryGetValue("token",out token) &&
            Regex.IsMatch(token as string ?? "",@"\A[A-Za-z0-9_-]{43}\z"))
            return new TableLaunch(origin,json.Serialize(new {token}));
        if (values.Count == 3 && values.TryGetValue("name",out name) && name is string &&
            ((string)name).Length <= 48 && !String.IsNullOrWhiteSpace((string)name) &&
            !Regex.IsMatch((string)name,@"[\x00-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]") &&
            values.TryGetValue("pin",out pin) && Regex.IsMatch(pin as string ?? "",@"\A[A-HJ-NP-Z2-9]{6}\z"))
            return new TableLaunch(origin,json.Serialize(new {pin,name}));
        return null;
    }
}

// Guest content runs in a separate WebView2 profile without the workspace
// key, native web messages, host objects or access to local DM commands.
// The guest listener remains the authority for every live data request.
internal sealed class TableWindow : Form {
    private readonly CoreWebView2Environment environment;
    internal readonly string Origin;
    private readonly string target;
    private readonly Action<string,string> report;
    private readonly WebView2 view;
    private readonly bool sheet;
    private string start;
    private bool dm, ready, full;
    private Rectangle previousBounds;
    private FormWindowState previousState;
    private static readonly string Root = Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"app");
    private const string SheetId = @"[A-Za-z0-9_](?:[A-Za-z0-9_.-]|%3[Aa]){0,127}";
    private const string Headers = "Cache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nX-Content-Type-Options: nosniff\r\n";
    private const string Policy = "Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
        "connect-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; " +
        "object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'\r\n";
    private static readonly Regex Module = new Regex(@"\A/(guest/(guest|part)|desktop/(app|part))-[A-Za-z0-9_-]{8}\.mjs\z");
    private static readonly Regex Images = new Regex(@"\A/art/(people|floors|keep|monsters|kin|animals|wonders|homestead|lineages|prop-sheet|decor-\d{1,2}|scenes)\.png\z");
    private static readonly Regex Maps = new Regex(@"\A/art/((coast|embersea|reaches)(-terrain)?|frontier(-([1-9]|10))?|reaches-cover|steam-(world|terrain))\.png\z");
    private static readonly Regex Reads = new Regex(@"\A/api/(session|table|sheet/(mine|events)|state|health)\z");
    private static readonly Regex Submissions = new Regex(@"\A/api/(admission|join|logout|party|rolls|market|move|beyond|room|sheet/(build|play|portrait|window|library|companions))\z");
    private static readonly Regex Picture = new Regex(@"\A/api/(?:assets/[a-f0-9]{64}\.(?:png|jpg|webp)|table/battle-map/[a-f0-9]{16}\.png)\z");

    internal TableWindow(CoreWebView2Environment env, TableLaunch launch, Action<string,string> notify, string popup = null) {
        environment=env;
        Origin=launch.Origin;
        start=launch.Start;
        report=notify;
        sheet=popup!=null;
        target=popup ?? (Origin+"/");
        Text=(sheet ? "Character sheet" : "Guest table")+"  ·  "+new Uri(Origin).Authority+"  ·  Lorekeep";
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor=Color.FromArgb(18,23,21);
        MinimumSize=sheet ? new Size(480,420) : new Size(590,440);
        StartPosition=FormStartPosition.CenterScreen;
        ClientSize=new Size(1160,810);
        if (!sheet) WindowState=FormWindowState.Maximized;
        Controls.Add(new Label { Text="Opening table…", ForeColor=Color.FromArgb(229,192,132), Dock=DockStyle.Fill,
            TextAlign=ContentAlignment.MiddleCenter, Font=new Font("Georgia",18) });
        view=new WebView2 { Dock=DockStyle.Fill, Visible=false, DefaultBackgroundColor=BackColor, AllowExternalDrop=false };
        Controls.Add(view);
        view.BringToFront();
        if (!sheet) Shown+=async (sender,args)=>{
            try { await Prepare(null); if (!IsDisposed) view.CoreWebView2.Navigate(target); }
            catch { Failed(); }
        };
    }

    private void Failed() {
        if (IsDisposed) return;
        report("error",Origin);
        Close();
    }
    internal void FocusTable() {
        if (WindowState==FormWindowState.Minimized) WindowState=FormWindowState.Normal;
        Show(); Activate(); view.Focus();
    }
    private bool Here(string uri) { return uri!=null && uri.StartsWith(Origin+"/",StringComparison.Ordinal); }
    private CoreWebView2WebResourceResponse Reply(string text, int status=200) {
        var stream=new MemoryStream(Encoding.UTF8.GetBytes(text),false);
        return environment.CreateWebResourceResponse(stream,status,status==200?"OK":"Forbidden",Headers+"Content-Type: application/json\r\n");
    }
    private CoreWebView2WebResourceResponse FileResponse(string path,string type) {
        // All names are trusted constants or exact allowlisted package paths.
        string file=Path.Combine(Root,path.Replace('/','\\'));
        var stream=new FileStream(file,FileMode.Open,FileAccess.Read,FileShare.Read|FileShare.Delete);
        return environment.CreateWebResourceResponse(stream,200,"OK",Headers+Policy+"Content-Type: "+type+
            "\r\nContent-Length: "+stream.Length+"\r\n");
    }
    private CoreWebView2WebResourceResponse Installed(string path) {
        if (path=="/") return FileResponse("shell/guest/index.html","text/html; charset=utf-8");
        if (Module.IsMatch(path) && (dm || path.StartsWith("/guest/",StringComparison.Ordinal)))
            return FileResponse("shell"+path,"text/javascript");
        if (Regex.IsMatch(path,@"\A/desktop/style-[a-f0-9]{16}\.css\z")) return FileResponse("shell"+path,"text/css");
        if (path=="/vendor/pdf.min.mjs" || path=="/vendor/pdf.worker.min.mjs") return FileResponse("public"+path,"text/javascript");
        if (Regex.IsMatch(path,@"\A/fonts/(dm-sans|alegreya|cinzel)\.woff2\z")) return FileResponse("public"+path,"font/woff2");
        if (path=="/mark.svg") return FileResponse("public/mark.svg","image/svg+xml");
        if (Images.IsMatch(path) || (dm && Maps.IsMatch(path))) return FileResponse("public"+path,"image/png");
        return null;
    }
    private void Route(object sender, CoreWebView2WebResourceRequestedEventArgs e) {
        try {
            var url=e.Request.Uri;
            var method=e.Request.Method;
            if (Here(url) && url.Length<1100) {
                var path=url.Substring(Origin.Length).Split('#')[0];
                var context=e.ResourceContext;
                bool fetch=context==CoreWebView2WebResourceContext.Fetch || context==CoreWebView2WebResourceContext.XmlHttpRequest;
                if (method=="GET" && path=="/__lorekeep/start" && fetch) {
                    e.Response=Reply(start);
                    start="{}";
                    return;
                }
                if (method=="POST" && fetch && (path=="/__lorekeep/joined" || path=="/__lorekeep/joined-dm" ||
                    path=="/__lorekeep/ended" || path=="/__lorekeep/close")) {
                    e.Response=Reply("{}");
                    if (path=="/__lorekeep/close") BeginInvoke(new Action(Close));
                    else {
                        dm=path=="/__lorekeep/joined-dm";
                        if(!sheet) report(path=="/__lorekeep/ended"?"ended":"joined",Origin);
                    }
                    return;
                }
                if (method=="GET") {
                    var file=Installed(path);
                    if (file!=null) { e.Response=file; return; }
                    if (Picture.IsMatch(path) && (context==CoreWebView2WebResourceContext.Image || fetch)) return;
                    if (Reads.IsMatch(path) && (fetch || (path=="/api/sheet/events" && context==CoreWebView2WebResourceContext.EventSource))) return;
                }
                if (fetch && ((method=="POST" && Submissions.IsMatch(path)) ||
                    (method=="PUT" && (path=="/api/state" || path=="/api/sheet")))) return;
            }
        } catch { /* Deny missing or invalid resources without a network fallback. */ }
        e.Response=Reply("{}",403);
    }
    private async Task Prepare(CoreWebView2NewWindowRequestedEventArgs popup) {
        var options=environment.CreateCoreWebView2ControllerOptions();
        options.ProfileName="GuestTables";
        await view.EnsureCoreWebView2Async(environment,options);
        if (IsDisposed) return;
        var core=view.CoreWebView2;
        var settings=core.Settings;
        settings.AreHostObjectsAllowed=false;
        settings.IsWebMessageEnabled=false;
        settings.AreDevToolsEnabled=false;
        settings.IsStatusBarEnabled=false;
        settings.IsGeneralAutofillEnabled=false;
        settings.IsPasswordAutosaveEnabled=false;
        settings.AreDefaultContextMenusEnabled=false;
        settings.IsSwipeNavigationEnabled=false;
        settings.AreDefaultScriptDialogsEnabled=false;
        if (popup!=null) popup.NewWindow=core;
        core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All,CoreWebView2WebResourceRequestSourceKinds.All);
        core.WebResourceRequested+=Route;
        core.NavigationStarting+=(s,e)=>{
            if (e.Uri!="about:blank" && e.Uri!=target) e.Cancel=true;
            dm=false;
        };
        core.FrameNavigationStarting+=(s,e)=>{e.Cancel=true;};
        core.PermissionRequested+=(s,e)=>{e.State=CoreWebView2PermissionState.Deny;};
        core.BasicAuthenticationRequested+=(s,e)=>{e.Cancel=true;};
        core.ClientCertificateRequested+=(s,e)=>{e.Handled=true;};
        core.LaunchingExternalUriScheme+=(s,e)=>{e.Cancel=true;};
        core.DownloadStarting+=(s,e)=>{
            if (!e.DownloadOperation.Uri.StartsWith("blob:"+Origin+"/",StringComparison.Ordinal)) e.Cancel=true;
        };
        core.NewWindowRequested+=Popup;
        core.WindowCloseRequested+=(s,e)=>Close();
        core.NavigationCompleted+=(s,e)=>{
            if (IsDisposed || core.Source=="about:blank") return;
            if (!e.IsSuccess && !ready) { Failed(); return; }
            ready=true; view.Visible=true; view.Focus();
        };
        if (sheet) core.DocumentTitleChanged+=(s,e)=>{
            if (!String.IsNullOrWhiteSpace(core.DocumentTitle)) Text=core.DocumentTitle;
        };
        view.KeyDown+=(s,e)=>{
            if(e.KeyCode!=Keys.F11) return;
            e.Handled=true;
            if (!full) {
                previousState=WindowState; previousBounds=RestoreBounds;
                WindowState=FormWindowState.Normal; FormBorderStyle=FormBorderStyle.None;
                WindowState=FormWindowState.Maximized;
            } else {
                WindowState=FormWindowState.Normal; FormBorderStyle=FormBorderStyle.Sizable;
                Bounds=previousBounds; WindowState=previousState;
            }
            full=!full;
        };
    }
    private async void Popup(object sender, CoreWebView2NewWindowRequestedEventArgs e) {
        e.Handled=true;
        if (!e.IsUserInitiated || e.OriginalSourceFrameInfo==null || e.OriginalSourceFrameInfo.Source!=view.CoreWebView2.Source) return;
        var url=e.Uri;
        if (!sheet && Here(url) && Regex.IsMatch(url.Substring(Origin.Length),
            dm ? @"\A/#sheet/"+SheetId+"/"+SheetId+@"\z" : @"\A/#my-sheet/"+SheetId+@"\z")) {
            var pending=e.GetDeferral();
            TableWindow child=null;
            try {
                child=new TableWindow(environment,new TableLaunch(Origin,"{}"),report,url);
                FormClosedEventHandler close=(s,args)=>child.Close();
                FormClosed+=close;
                child.FormClosed+=(s,args)=>FormClosed-=close;
                child.Show();
                await child.Prepare(e);
            } catch {
                if(child!=null && !child.IsDisposed) child.Close();
                if(!IsDisposed) Program.Fail("Couldn't open the table's character sheet.");
            } finally {pending.Complete();}
            return;
        }
        Uri link;
        if (Uri.TryCreate(url,UriKind.Absolute,out link) && link.Scheme=="https" && link.IsDefaultPort &&
            link.UserInfo.Length==0 && (link.Host=="discord.com" || link.Host=="www.dndbeyond.com" || link.Host=="dndbeyond.com")) {
            try { Program.Open(link.AbsoluteUri); } catch { Program.Fail("Couldn't open this link."); }
        }
    }
}
