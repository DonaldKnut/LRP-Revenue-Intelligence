import 'reflect-metadata';
import { AppDataSource } from '../data-source';
import { User } from '../entities';

/**
 * Dev helper: bind a WhatsApp number to the seeded demo user so the
 * link-required bot can be tested locally without the full OTP flow.
 *
 * Usage: npm run whatsapp:link -- +2348012345678
 */
async function main() {
  const target = process.argv[2];
  if (!target) {
    // eslint-disable-next-line no-console
    console.error('Usage: npm run whatsapp:link -- +2348012345678');
    process.exit(1);
  }

  const demoPhone = '+2348000000001';
  await AppDataSource.initialize();
  const users = AppDataSource.getRepository(User);
  const demo = await users.findOne({ where: { phoneE164: demoPhone } });
  if (!demo) {
    // eslint-disable-next-line no-console
    console.error('Demo user not found. Run: npm run seed:dev');
    await AppDataSource.destroy();
    process.exit(1);
  }

  demo.whatsappPhoneE164 = target.startsWith('+') ? target : `+${target}`;
  demo.whatsappLinkedAt = new Date();
  await users.save(demo);

  // eslint-disable-next-line no-console
  console.log(
    `Linked ${demo.whatsappPhoneE164} to demo user ${demo.id} (${demo.firstName} ${demo.lastName}).`,
  );
  await AppDataSource.destroy();
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
