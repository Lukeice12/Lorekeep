import { kana, ironworks, rain, blood } from './steam-city-industry.mjs';
import { graindonedain, purlpurn, ahenia, lilium, vernie } from './steam-city-gardens.mjs';
import { granda, akhmedella, holy, zenopolitan } from './steam-city-coasts.mjs';
import { leinum, xinagaom, satus, nym } from './steam-city-winter.mjs';

const cities={
  kana, dashnormantica:ironworks, 'city-of-rain':rain, 'city-of-blood':blood,
  graindonedain, purlpurn, ahenia, lilium, vernie,
  granda, akhmedella, 'holy-city':holy, zenopolitan,
  leinum, xinagaom, satus, nym,
};

// Keep the atlas lightweight. Only the selected city and its furnished
// addresses are materialized, with fresh object IDs on every instantiation.
export function makeSteamCity(slug,locationId='',name=slug) {
  if(!Object.hasOwn(cities,slug)) throw Error('Unknown city '+slug);
  return cities[slug]({site:{key:slug},name,locationId});
}
