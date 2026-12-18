# Lorekeep rules and bestiary sources

This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at [https://dnd.wizards.com/resources/systems-reference-document](https://dnd.wizards.com/resources/systems-reference-document). The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at [https://creativecommons.org/licenses/by/4.0/legalcode](https://creativecommons.org/licenses/by/4.0/legalcode).

The [official PDF](https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1.pdf) includes the attribution and terms on its first page.

## Character builder

This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at [https://www.dndbeyond.com/srd](https://www.dndbeyond.com/srd). The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at [https://creativecommons.org/licenses/by/4.0/legalcode](https://creativecommons.org/licenses/by/4.0/legalcode).

The equipment catalog adapts the SRD 5.2 and 5.1 records from [Open5e](https://open5e.com/) for [magic items](https://api.open5e.com/v2/magicitems/), [gear](https://api.open5e.com/v2/items/) and [services](https://api.open5e.com/v2/services/). It adds revised SRD 5.2.1 item families, separates variants by edition and base item, formats tables for the sheet and derives equipment bonuses locally. Run `node scripts/prepare-armory.mjs` to regenerate the inventory. The generator verifies each source license and checks all 258 revised magic item headings. Personal imports stay separate from the built-in catalog.

Lorekeep adapts the class and equipment tables, calculates sheet values and presents short play reminders. It also keeps earlier spell options for compatibility with existing characters. The catalogs label additional sources separately. Their option names help match a character to its sheet. The play reminders summarize how to use each choice at the table.

### Spell and class references

Run `node scripts/prepare-classic.mjs` to rebuild the earlier class progressions and reference panels. The script uses the CC BY SRD records from [Open5e v2](https://api.open5e.com/v2/) and the class lists on pages 105–113 of SRD 5.1. It separates subclass grants from the general class lists, normalizes punctuation and converts source tables to compact entries. The reference panels include 319 earlier and 339 revised SRD spell descriptions. Both this script and the armory generator accept a local Open5e response cache as their optional first argument.

The [2014 class spell index](https://media.wizards.com/2015/downloads/dnd/DnD_SpellLists_1.0.pdf), [revised class rules](https://www.dndbeyond.com/sources/dnd/br-2024/character-classes) and [Blood Hunter class page](https://www.dndbeyond.com/classes/357975-blood-hunter) informed the access checks and original play reminders for options outside the SRDs. The library separates earlier and revised rules even when two spells or classes have the same name. It does not contain copies of paid sourcebooks.

## Reference data

Lorekeep uses the [English 2014 monster data from 5e-bits](https://github.com/5e-bits/5e-database/blob/a6212beb4b278917c2cff41c2b04c4ef4f3e0d6f/src/2014/en/5e-SRD-Monsters.json). The pinned snapshot has 334 stat blocks, including separate forms, ages and swarms. Lorekeep groups 97 beasts and swarms under Animals and 237 other entries under Monsters, including humanoids. It rearranges numeric statistics and text for compact display, formats uses and recharges, derives initiative from Dexterity, uses the first AC as the default and lists alternate AC values separately. It omits API links and external art. It does not automate rules adjudication.

The app includes the prepared data and works offline. To rebuild that data for development, save the linked JSON locally and run `node scripts/prepare-bestiary.mjs path/to/5e-SRD-Monsters.json`. The output includes a SHA-256 checksum for the input.

The revised bestiary derives 330 creature profiles from the English [SRD 5.2.1](https://www.dndbeyond.com/srd) on pages 258–364. It preserves the revised initiative bonuses, scores, defenses, actions and page references, with changes to line wrapping and table structure for the app. Use Python 3.10 or later with `pdfplumber` and run `python scripts/prepare-revised-bestiary.py path/to/SRD_CC_v5.2.1.pdf`. After regenerating the bestiaries run `node scripts/prepare-forms.mjs` to rebuild the lightweight form list for the character builder.

Other profiles include 42 play aids for the starter adventures, the free revised creature list and Spelljammer. Sources include [Frozen Sick](https://www.dndbeyond.com/sources/dnd/wa/frozen-sick), [Spelljammer Creatures](https://www.dndbeyond.com/sources/dnd/mcv1/spelljammer-creatures) and the [free creature stat blocks](https://www.dndbeyond.com/sources/dnd/br-2024/creature-stat-blocks). Use the labels in the app to distinguish source references, adapted mechanics and original encounters. The app supplies its own illustrations.

## Original additions

The 76 playable ancestry profiles, 32 extra animals and [60 additional variants](public/bestiary-variants.mjs) are original house options. Variants comprise 30 animal and 30 monster profiles and reuse the closest existing portrait. Their traits, speeds, ability scores and challenge ratings have not been playtested. The illustrations are documented in [ART.md](ART.md).
