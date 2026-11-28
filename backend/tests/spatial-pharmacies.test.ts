import { calculateHaversineDistance, db } from '../src/db/database';
import { pharmacyService } from '../src/modules/pharmacies/pharmacy.service';

describe('Module 1 - Pharmacies & Géolocalisation Spatiale', () => {
  it('calcule correctement la distance géodésique Haversine (Paris Opéra -> Paris Saint-Germain)', () => {
    const dist = calculateHaversineDistance(48.8708, 2.3322, 48.8525, 2.3308);
    expect(dist).toBeGreaterThan(1.8);
    expect(dist).toBeLessThan(2.3);
  });

  it('filtre les pharmacies par rayon kilométrique et les trie par proximité croissante', async () => {
    const results = await pharmacyService.search({
      latitude: 48.871,
      longitude: 2.332,
      radius_km: 5,
    });

    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0].name).toContain('Opéra');
    expect(results[0].distance_km).toBeLessThan(0.5);

    const lyonPharma = results.find((p) => p.city === 'Lyon');
    expect(lyonPharma).toBeUndefined();
  });

  it('isole et retourne les pharmacies de garde actives', async () => {
    const results = await pharmacyService.search({
      on_duty_only: true,
    });

    expect(results.length).toBeGreaterThanOrEqual(1);
    results.forEach((p) => {
      expect(p.active_duty).toBeDefined();
    });
  });

  it('permet de filtrer les pharmacies par service spécifique (ex: Vaccination)', async () => {
    const results = await pharmacyService.search({
      service: 'Vaccination',
    });

    expect(results.length).toBeGreaterThan(0);
    results.forEach((p) => {
      const hasVaccination = p.services.some((s) => s.toLowerCase().includes('vaccination'));
      expect(hasVaccination).toBe(true);
    });
  });
});
