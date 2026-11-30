import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/prisma';

const statusSchema = z.object({ id: z.string().min(1), status: z.enum(['PENDING', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'READY_FOR_PICKUP', 'DELIVERED', 'CANCELLED']) });

export async function GET() {
  if (!await isAdmin()) return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  const orders = await db.order.findMany({ include: { items: true }, orderBy: { createdAt: 'desc' }, take: 100 });
  return NextResponse.json(orders);
}

export async function PATCH(req: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  const parsed = statusSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'بيانات تحديث الطلب غير صالحة.' }, { status: 400 });
  const { id, status } = parsed.data;
  try {
    const order = await db.$transaction(async (tx) => {
      const current = await tx.order.findUnique({ where: { id }, include: { items: true } });
      if (!current) throw new Error('الطلب غير موجود.');
      if (current.status === 'DELIVERED' && status === 'CANCELLED') throw new Error('لا يمكن إلغاء طلب تم تسليمه.');
      if (current.status === 'CANCELLED' && status !== 'CANCELLED') throw new Error('لا يمكن إعادة فتح طلب ملغي.');
      if (status === 'CANCELLED' && current.status !== 'CANCELLED') {
        for (const item of current.items) {
          await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
          await tx.stockMovement.create({ data: { productId: item.productId, quantity: item.quantity, reason: 'ORDER_CANCELLED', note: current.orderNumber } });
        }
      }
      return tx.order.update({ where: { id }, data: { status } });
    }, { isolationLevel: 'Serializable' });
    return NextResponse.json(order);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'تعذر تحديث الطلب.' }, { status: 400 });
  }
}
