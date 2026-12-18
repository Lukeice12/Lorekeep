// Battle maps are saved as simple, single-frame RGBA PNGs. One IDAT and
// unfiltered rows keep the table's decoder independent of the upload format.
export const MAP_EDGE=2048, MAP_BYTES=12*1024*1024;
const crcTable=Uint32Array.from({length:256},(_,i)=>{
  for(let n=0;n<8;n++) i=i&1 ? 0xedb88320^(i>>>1) : i>>>1;
  return i;
});
export function pngCRC(bytes) {
  let c=0xffffffff;
  for(const byte of bytes) c=crcTable[(c^byte)&255]^(c>>>8);
  return (c^0xffffffff)>>>0;
}
export function packMapPNG(width,height,compressed,crc=pngCRC) {
  const png=new Uint8Array(57+compressed.length), view=new DataView(png.buffer);
  png.set([137,80,78,71,13,10,26,10]);
  function chunk(pos,tag,data) {
    view.setUint32(pos,data.length);
    for(let i=0;i<4;i++) png[pos+4+i]=tag.charCodeAt(i);
    png.set(data,pos+8);
    view.setUint32(pos+8+data.length,crc(png.subarray(pos+4,pos+8+data.length)));
  }
  const header=new Uint8Array(13), dimensions=new DataView(header.buffer);
  dimensions.setUint32(0,width);
  dimensions.setUint32(4,height);
  header.set([8,6],8);
  chunk(8,'IHDR',header);
  chunk(33,'IDAT',compressed);
  chunk(45+compressed.length,'IEND',new Uint8Array());
  return png;
}
export async function encodeMapPNG(canvas) {
  const {width,height}=canvas, stride=width*4;
  const pixels=canvas.getContext('2d').getImageData(0,0,width,height).data;
  const rows=new Uint8Array((1+stride)*height);
  for(let y=0;y<height;y++) rows.set(pixels.subarray(y*stride,(y+1)*stride),y*(1+stride)+1);
  const stream=new Blob([rows]).stream().pipeThrough(new CompressionStream('deflate'));
  const packed=packMapPNG(width,height,new Uint8Array(await new Response(stream).arrayBuffer()));
  return new Blob([packed],{type:'image/png'});
}
