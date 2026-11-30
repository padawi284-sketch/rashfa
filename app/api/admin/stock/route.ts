import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/prisma';

const stockSchema = z.object({ productId: z.string().min(1), quantity: z.number().int().min(-10000).max(10000).refine((n) => n !== 0), reason: z.string().trim().min(1).max(40).default('MANUAL'), note: z.string().trim().max(500).optional() });

export async function POST(req: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  const parsed = stockSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'بيانات حركة المخزون غير صالحة.' }, { status: 400 });
  const { productId, quantity, reason, note } = parsed.data;
  try {
    const result = await db.$transaction(async (tx) => {
      const current = await tx.product.findUnique({ where: { id: productId }, select: { stock: true } });
      if (!current) throw new Error('المنتج غير موجود.');
      if (current.stock + quantity < 0) throw new Error('المخزون لا يمكن أن يكون بالسالب.');
      const product = await tx.product.update({ where: { id: productId }, data: { stock: { increment: quantity } } });
      await tx.stockMovement.create({ data: { productId, quantity, reason, note } });
      return product;
    }, { isolationLevel: 'Serializable' });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'تعذر تحديث المخزون.' }, { status: 400 });
  }
}
