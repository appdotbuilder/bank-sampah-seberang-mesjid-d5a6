import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';

// Import schemas
import { z } from 'zod';
import { 
  loginInputSchema, 
  createUserInputSchema, 
  updateUserInputSchema,
  createNasabahInputSchema,
  updateNasabahInputSchema,
  createPetugasInputSchema,
  createJenisSampahInputSchema,
  updateJenisSampahInputSchema,
  createPengepulInputSchema,
  createTransaksiSetoranInputSchema,
  createTransaksiTarikInputSchema,
  createTransaksiPengepulInputSchema,
  laporanQuerySchema
} from './schema';

// Import handlers
import { login, logout } from './handlers/auth';
import { getDashboardData } from './handlers/dashboard';
import { getUsers, getUserById, createUser, updateUser, deleteUser } from './handlers/users';
import { getNasabah, getNasabahById, createNasabah, updateNasabah, deleteNasabah } from './handlers/nasabah';
import { getPetugas, getPetugasById, createPetugas, updatePetugas, deletePetugas } from './handlers/petugas';
import { getJenisSampah, getJenisSampahById, createJenisSampah, updateJenisSampah, deleteJenisSampah } from './handlers/jenis_sampah';
import { getPengepul, getPengepulById, createPengepul, updatePengepul, deletePengepul } from './handlers/pengepul';
import { 
  getTransaksiSetoran, 
  getTransaksiSetoranById, 
  createTransaksiSetoran, 
  getTransaksiSetoranByNasabah,
  getTransaksiSetoranByDateRange
} from './handlers/transaksi_setoran';
import { 
  getTransaksiTarik, 
  getTransaksiTarikById, 
  createTransaksiTarik, 
  getTransaksiTarikByNasabah,
  getTransaksiTarikByDateRange,
  getRecentTransaksiTarik
} from './handlers/transaksi_tarik';
import { 
  getTransaksiPengepul, 
  getTransaksiPengepulById, 
  createTransaksiPengepul,
  getTransaksiPengepulByDateRange,
  getTotalSampahTerkirim
} from './handlers/transaksi_pengepul';
import { 
  getLaporanTransaksi, 
  getLaporanNasabah, 
  generateNotaPenyetoran, 
  generateBuktiPenarikan 
} from './handlers/laporan';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Authentication routes
  auth: router({
    login: publicProcedure
      .input(loginInputSchema)
      .mutation(({ input }) => login(input)),
    logout: publicProcedure
      .mutation(() => logout()),
  }),

  // Dashboard route
  dashboard: publicProcedure
    .query(() => getDashboardData()),

  // User management routes
  users: router({
    getAll: publicProcedure
      .query(() => getUsers()),
    getById: publicProcedure
      .input(z.number())
      .query(({ input }) => getUserById(input)),
    create: publicProcedure
      .input(createUserInputSchema)
      .mutation(({ input }) => createUser(input)),
    update: publicProcedure
      .input(updateUserInputSchema)
      .mutation(({ input }) => updateUser(input)),
    delete: publicProcedure
      .input(z.number())
      .mutation(({ input }) => deleteUser(input)),
  }),

  // Nasabah routes
  nasabah: router({
    getAll: publicProcedure
      .query(() => getNasabah()),
    getById: publicProcedure
      .input(z.number())
      .query(({ input }) => getNasabahById(input)),
    create: publicProcedure
      .input(createNasabahInputSchema)
      .mutation(({ input }) => createNasabah(input)),
    update: publicProcedure
      .input(updateNasabahInputSchema)
      .mutation(({ input }) => updateNasabah(input)),
    delete: publicProcedure
      .input(z.number())
      .mutation(({ input }) => deleteNasabah(input)),
  }),

  // Petugas routes
  petugas: router({
    getAll: publicProcedure
      .query(() => getPetugas()),
    getById: publicProcedure
      .input(z.number())
      .query(({ input }) => getPetugasById(input)),
    create: publicProcedure
      .input(createPetugasInputSchema)
      .mutation(({ input }) => createPetugas(input)),
    update: publicProcedure
      .input(z.object({ 
        id: z.number(), 
        kode: z.string().optional(), 
        nama: z.string().optional(), 
        nik: z.string().optional(), 
        alamat: z.string().optional(), 
        instansi: z.string().optional() 
      }))
      .mutation(({ input }) => updatePetugas(input)),
    delete: publicProcedure
      .input(z.number())
      .mutation(({ input }) => deletePetugas(input)),
  }),

  // Jenis Sampah routes
  jenisSampah: router({
    getAll: publicProcedure
      .query(() => getJenisSampah()),
    getById: publicProcedure
      .input(z.number())
      .query(({ input }) => getJenisSampahById(input)),
    create: publicProcedure
      .input(createJenisSampahInputSchema)
      .mutation(({ input }) => createJenisSampah(input)),
    update: publicProcedure
      .input(updateJenisSampahInputSchema)
      .mutation(({ input }) => updateJenisSampah(input)),
    delete: publicProcedure
      .input(z.number())
      .mutation(({ input }) => deleteJenisSampah(input)),
  }),

  // Pengepul routes
  pengepul: router({
    getAll: publicProcedure
      .query(() => getPengepul()),
    getById: publicProcedure
      .input(z.number())
      .query(({ input }) => getPengepulById(input)),
    create: publicProcedure
      .input(createPengepulInputSchema)
      .mutation(({ input }) => createPengepul(input)),
    update: publicProcedure
      .input(z.object({ 
        id: z.number(), 
        kode: z.string().optional(), 
        nama: z.string().optional(), 
        alamat: z.string().optional() 
      }))
      .mutation(({ input }) => updatePengepul(input)),
    delete: publicProcedure
      .input(z.number())
      .mutation(({ input }) => deletePengepul(input)),
  }),

  // Transaksi Setoran routes
  transaksiSetoran: router({
    getAll: publicProcedure
      .query(() => getTransaksiSetoran()),
    getById: publicProcedure
      .input(z.number())
      .query(({ input }) => getTransaksiSetoranById(input)),
    create: publicProcedure
      .input(createTransaksiSetoranInputSchema)
      .mutation(({ input }) => createTransaksiSetoran(input)),
    getByNasabah: publicProcedure
      .input(z.number())
      .query(({ input }) => getTransaksiSetoranByNasabah(input)),
    getByDateRange: publicProcedure
      .input(z.object({ start_date: z.coerce.date(), end_date: z.coerce.date() }))
      .query(({ input }) => getTransaksiSetoranByDateRange(input.start_date, input.end_date)),
  }),

  // Transaksi Tarik routes
  transaksiTarik: router({
    getAll: publicProcedure
      .query(() => getTransaksiTarik()),
    getById: publicProcedure
      .input(z.number())
      .query(({ input }) => getTransaksiTarikById(input)),
    create: publicProcedure
      .input(createTransaksiTarikInputSchema)
      .mutation(({ input }) => createTransaksiTarik(input)),
    getByNasabah: publicProcedure
      .input(z.number())
      .query(({ input }) => getTransaksiTarikByNasabah(input)),
    getByDateRange: publicProcedure
      .input(z.object({ start_date: z.coerce.date(), end_date: z.coerce.date() }))
      .query(({ input }) => getTransaksiTarikByDateRange(input.start_date, input.end_date)),
    getRecent: publicProcedure
      .input(z.number().optional())
      .query(({ input }) => getRecentTransaksiTarik(input)),
  }),

  // Transaksi Pengepul routes
  transaksiPengepul: router({
    getAll: publicProcedure
      .query(() => getTransaksiPengepul()),
    getById: publicProcedure
      .input(z.number())
      .query(({ input }) => getTransaksiPengepulById(input)),
    create: publicProcedure
      .input(createTransaksiPengepulInputSchema)
      .mutation(({ input }) => createTransaksiPengepul(input)),
    getByDateRange: publicProcedure
      .input(z.object({ start_date: z.coerce.date(), end_date: z.coerce.date() }))
      .query(({ input }) => getTransaksiPengepulByDateRange(input.start_date, input.end_date)),
    getTotalTerkirim: publicProcedure
      .query(() => getTotalSampahTerkirim()),
  }),

  // Laporan routes
  laporan: router({
    getTransaksi: publicProcedure
      .input(laporanQuerySchema)
      .query(({ input }) => getLaporanTransaksi(input)),
    getNasabah: publicProcedure
      .input(z.object({ nasabah_id: z.number(), query: laporanQuerySchema }))
      .query(({ input }) => getLaporanNasabah(input.nasabah_id, input.query)),
    generateNota: publicProcedure
      .input(z.number())
      .query(({ input }) => generateNotaPenyetoran(input)),
    generateBukti: publicProcedure
      .input(z.number())
      .query(({ input }) => generateBuktiPenarikan(input)),
  }),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`Bank Sampah TRPC server listening at port: ${port}`);
}

start();