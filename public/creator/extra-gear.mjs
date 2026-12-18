// Optional tabletop profiles. These rows use the same copper, weight and
// dice convention as the core creator. A null price requires a table grant.
const firearm=(name,weight,roll,distance,reload,traits,mastery,element='Piercing',price=null)=>
  [name,'Martial Ranged',weight,price,roll,element,
    ['Ammunition (Range '+distance+')','Reload '+reload,traits].filter(Boolean).join(', '),mastery];

export const ranged=[
  firearm('Antimatter Rifle',10,'6d8','120/360',2,'Two-Handed','Sap','Necrotic'),
  firearm('Laser Pistol',2,'3d6','40/120',50,'','Vex','Radiant'),
  firearm('Laser Rifle',7,'3d8','100/300',30,'Two-Handed','Slow','Radiant'),
  firearm('Pistol, Automatic',3,'2d6','50/150',15,'','Vex'),
  firearm('Revolver',3,'2d8','40/120',6,'','Sap'),
  firearm('Rifle, Automatic',8,'2d8','80/240',30,'Burst Fire, Two-Handed','Slow'),
  firearm('Rifle, Hunting',8,'2d10','80/240',5,'Two-Handed','Slow'),
  firearm('Shotgun',7,'2d8','30/90',2,'Two-Handed','Push')
];
export const exandria=[
  firearm('Bad News (Exandria)',25,'2d12','200/800',1,'Misfire 3, Two-Handed',''),
  firearm('Blunderbuss (Exandria)',10,'2d8','15/60',1,'Misfire 2','','Piercing',30000),
  firearm('Hand Mortar (Exandria)',10,'2d8','30/60',1,'Misfire 3, Explosive','','Fire'),
  firearm('Musket (Exandria)',10,'1d12','120/480',1,'Misfire 2, Two-Handed','','Piercing',30000),
  firearm('Palm Pistol (Exandria)',1,'1d8','40/160',1,'Misfire 1, Light','','Piercing',5000),
  firearm('Pepperbox (Exandria)',5,'1d10','80/320',6,'Misfire 2','','Piercing',25000),
  firearm('Pistol (Exandria)',3,'1d10','60/240',4,'Misfire 1','','Piercing',15000)
];
export const optionalGear=[
  ...ranged,...exandria,
  ['Boomerang','Simple Ranged',0.25,null,'1d4','Bludgeoning','Thrown (Range 60/120), Returns on a miss',''],
  ['Yklwa','Simple Melee',3,100,'1d8','Piercing','Thrown (Range 10/30)',''],
  ['Spiked Armor','Medium Armor',45,7500,14,0,true]
];
