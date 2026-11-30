import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/prisma';

const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().max(1000).default(''),
  price: z.number().int().positive().max(10_000_000),
  sku: z.string().trim().min(2).max(64),
  stock: z.number().int().min(0).max(1_000_000).default(0),
  categoryId: z.string().min(1),
  featured: z.boolean().default(false),
});

export async function GET() {
  if (!await isAdmin()) return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  return NextResponse.json(await db.product.findMany({ include: { category: true }, orderBy: { createdAt: 'desc' } }));
}

export async function POST(req: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  const parsed = productSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'بيانات المنتج غير صالحة.' }, { status: 400 });
  try {
    const product = await db.product.create({ data: parsed.data });
    return NextResponse.json(product, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'تعذر إنشاء المنتج. تأكد من عدم تكرار الرابط أو رمز SKU.' }, { status: 400 });
  }
}
