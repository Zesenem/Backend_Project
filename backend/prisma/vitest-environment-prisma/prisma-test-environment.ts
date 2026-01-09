import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import type { Environment } from 'vitest/environments';

const prisma = new PrismaClient();

function generateDatabaseUrl(schema: string) {
    if(!process.env.DATABASE_URL) {
        throw new Error('DATABASE_URL is not set in environment variables');
    }
    const url = new URL(process.env.DATABASE_URL);
    url.searchParams.set('schema', schema);
    return url.toString();
}


export default <Environment>{
    name: 'prisma',
    transformMode: 'ssr',

    async setup() {
        const schema = crypto.randomUUID();
        const databaseUrl = generateDatabaseUrl(schema);

        process.env.DATABASE_URL = databaseUrl;

        console.log('Setting up test environment with schema:', schema);
        
        try {
            execSync('npx prisma migrate deploy', {
                env: {
                    ...process.env,
                    DATABASE_URL: databaseUrl,
                },
                stdio: 'pipe',
                timeout: 30000, // 30 second timeout
            });
            console.log('Migrations completed successfully');
        } catch (error) {
            console.error('Migration failed:', error);
            throw error;
        }

        return {
            async teardown() {
                await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE;`);
                await prisma.$disconnect();
            }
        }
    }
}