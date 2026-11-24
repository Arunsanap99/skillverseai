import { importAllRepositoriesToFirebase } from './importAllToFirebase.js';

console.log('Invoking Firebase seed script...');
await importAllRepositoriesToFirebase();
