import { rooms } from './art-homes-rooms.mjs';
import { service } from './art-homes-service.mjs';
import { inn } from './art-homes-inn.mjs';
import { still } from './art-homes-still.mjs';

export const homeArt = [...rooms, ...service, ...inn, ...still];
