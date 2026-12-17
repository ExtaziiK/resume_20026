import { AIPlanet } from './planets/AIPlanet';
import { CareerPlanet } from './planets/CareerPlanet';
import { CloudPlanet } from './planets/CloudPlanet';
import { ContactPlanet } from './planets/ContactPlanet';
import { DevOpsPlanet } from './planets/DevOpsPlanet';
import { EducationPlanet } from './planets/EducationPlanet';
import { EngineeringPlanet } from './planets/EngineeringPlanet';
import { IdentityPlanet } from './planets/IdentityPlanet';

export function Planets() {
  return (
    <>
      <IdentityPlanet />
      <AIPlanet />
      <CloudPlanet />
      <DevOpsPlanet />
      <EngineeringPlanet />
      <CareerPlanet />
      <EducationPlanet />
      <ContactPlanet />
    </>
  );
}
