# Lorekeep rules and bestiary sources

This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at [https://dnd.wizards.com/resources/systems-reference-document](https://dnd.wizards.com/resources/systems-reference-document). The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at [https://creativecommons.org/licenses/by/4.0/legalcode](https://creativecommons.org/licenses/by/4.0/legalcode).

The [official PDF](https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1.pdf) includes the attribution and terms on its first page.

## Character builder

This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at [https://www.dndbeyond.com/srd](https://www.dndbeyond.com/srd). The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at [https://creativecommons.org/licenses/by/4.0/legalcode](https://creativecommons.org/licenses/by/4.0/legalcode).

Lorekeep adapts the class and equipment tables, calculates sheet values and presents short play reminders. It also keeps earlier spell options for compatibility with existing characters. The catalogs label additional sources separately. Their option names help match a character to its sheet. The play reminders summarize how to use each choice at the table.

## Reference data

Lorekeep uses the [English 2014 monster data from 5e-bits](https://github.com/5e-bits/5e-database/blob/a6212beb4b278917c2cff41c2b04c4ef4f3e0d6f/src/2014/en/5e-SRD-Monsters.json). The pinned snapshot has 334 stat blocks, including separate forms, ages and swarms. Lorekeep groups 97 beasts and swarms under Animals and 237 other entries under Monsters, including humanoids. It rearranges numeric statistics and text for compact display, formats uses and recharges, derives initiative from Dexterity, uses the first AC as the default and lists alternate AC values separately. It omits API links and external art. It does not automate rules adjudication.

The app includes the prepared data and works offline. To rebuild that data for development, save the linked JSON locally and run `node scripts/prepare-bestiary.mjs path/to/5e-SRD-Monsters.json`. The output includes a SHA-256 checksum for the input.

## Original additions

The 76 playable ancestry profiles, 32 extra animals and [60 additional variants](public/bestiary-variants.mjs) are original house options. Variants comprise 30 animal and 30 monster profiles and reuse the closest existing portrait. Their traits, speeds, ability scores and challenge ratings have not been playtested. The illustrations are documented in [ART.md](ART.md).
