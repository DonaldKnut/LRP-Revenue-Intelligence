import 'reflect-metadata';
import * as bcrypt from 'bcryptjs';
import { AppDataSource } from '../data-source';
import {
  Agency,
  DataFreshness,
  GeographicUnit,
  User,
  UserGeoPermission,
} from '../entities';
import { DataSourceKind, GeographicLevel, UserRole, UserStatus } from '../../common/enums';

/**
 * Development-only seed. Do not run against production.
 * Contains synthetic people and places — no real personal data.
 */
async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed production database');
  }

  await AppDataSource.initialize();
  const agencies = AppDataSource.getRepository(Agency);
  const users = AppDataSource.getRepository(User);
  const geos = AppDataSource.getRepository(GeographicUnit);
  const perms = AppDataSource.getRepository(UserGeoPermission);
  const freshness = AppDataSource.getRepository(DataFreshness);

  let agency = await agencies.findOne({ where: { code: 'DEMO-AGENCY' } });
  if (!agency) {
    agency = await agencies.save(
      agencies.create({
        id: '00000000-0000-4000-8000-000000000001',
        code: 'DEMO-AGENCY',
        name: 'Demo Revenue Agency',
        isActive: true,
      }),
    );
  }

  let lga = await geos.findOne({ where: { code: 'LGA-DEMO-01' } });
  if (!lga) {
    lga = await geos.save(
      geos.create({
        code: 'LGA-DEMO-01',
        name: 'Demo LGA',
        level: GeographicLevel.LGA,
        parentId: null,
        isActive: true,
      }),
    );
    const ward = await geos.save(
      geos.create({
        code: 'WARD-DEMO-01',
        name: 'Demo Ward',
        level: GeographicLevel.WARD,
        parentId: lga.id,
        isActive: true,
      }),
    );
    await geos.save(
      geos.create({
        code: 'STREET-DEMO-01',
        name: 'Demo Street',
        level: GeographicLevel.STREET,
        parentId: ward.id,
        isActive: true,
      }),
    );
  }

  const phone = '+2348000000001';
  let user = await users.findOne({ where: { phoneE164: phone } });
  if (!user) {
    user = await users.save(
      users.create({
        phoneE164: phone,
        firstName: 'Demo',
        lastName: 'Analyst',
        email: 'demo.analyst@example.com',
        passwordHash: await bcrypt.hash('ChangeMe123!', 12),
        role: UserRole.AGENCY_ADMIN,
        status: UserStatus.ACTIVE,
        agencyId: agency.id,
        phoneVerifiedAt: new Date(),
      }),
    );
    await perms.save(
      perms.create({
        userId: user.id,
        geographicUnitId: lga.id,
        includeDescendants: true,
      }),
    );
  }

  const existingFreshness = await freshness.findOne({
    where: { datasetKey: 'revenue_collections' },
  });
  if (!existingFreshness) {
    await freshness.save(
      freshness.create({
        datasetKey: 'revenue_collections',
        sourceKind: DataSourceKind.REPORTING,
        sourceLabel: 'Dev seed reporting layer',
        asOf: new Date(),
        notes: 'Synthetic development freshness marker',
      }),
    );
  }

  // eslint-disable-next-line no-console
  console.log('Dev seed complete. Demo user phone=+2348000000001 password=ChangeMe123!');
  await AppDataSource.destroy();
}

seed().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});