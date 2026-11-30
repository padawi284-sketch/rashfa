import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { aggregateItems, calculateDeliveryFee } from '@/lib/order';
import { db } from '@/lib/prisma';

const schema = z.object({
  customerName: z.string().trim().min(3).max(100),
  phone: z.string().trim().regex(/^[0-9+()\-\s]{8,18}$/),
  email: z.union([z.string().email(), z.literal(''), z.null()]).optional(),
  address: z.string().trim().max(500).optional().nullable(),
  area: z.string().trim().max(100).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  fulfillment: z.enum(['DELIVERY', 'PICKUP']),
  paymentMethod: z.enum(['CASH_ON_DELIVERY', 'CASH_AT_STORE']),
  items: z.array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(50) })).min(1).max(30),
}).superRefine((value, ctx) => {
  if (value.fulfillment === 'DELIVERY' && (!value.address?.trim() || !value.area?.trim())) {
    ctx.addIssue({ code: 'custom', message: 'من فضلك أدخل عنوان التوصيل والمنطقة.', path: ['address'] });
  }
  if (value.fulfillment === 'PICKUP' && value.paymentMethod !== 'CASH_AT_STORE') {
    ctx.addIssue({ code: 'custom', message: 'اختر الدفع النقدي في الفرع للاستلام.', path: ['paymentMethod'] });
  }
  if (value.fulfillment === 'DELIVERY' && value.paymentMethod !== 'CASH_ON_DELIVERY') {
    ctx.addIssue({ code: 'custom', message: 'اختر الدفع عند الاستلام للتوصيل.', path: ['paymentMethod'] });
  }
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'البيانات المدخلة غير صحيحة أو غير مكتملة.' }, { status: 400 });
  const input = parsed.data;
  const items = aggregateItems(input.items);

  try {
    const result = await db.$transaction(async (tx) => {
      const products = await tx.product.findMany({ where: { id: { in: items.map((i) => i.productId) }, active: true } });
      if (products.length !== items.length) throw new Error('بعض المنتجات لم تعد متاحة.');

      let subtotal = 0;
      const lines = items.map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) throw new Error('بعض المنتجات لم تعد متاحة.');
        if (product.stock < item.quantity) throw new Error(`الكمية المطلوبة من ${product.name} غير متوفرة.`);
        subtotal += product.price * item.quantity;
        return { productId: product.id, name: product.name, unitPrice: product.price, quantity: item.quantity };
      });

      const [feeSetting, thresholdSetting] = await Promise.all([
        tx.setting.findUnique({ where: { key: 'delivery_fee' } }),
        tx.setting.findUnique({ where: { key: 'free_delivery_threshold' } }),
      ]);
      const deliveryFee = calculateDeliveryFee(input.fulfillment, subtotal, Number(feeSetting?.value ?? 25), Number(thresholdSetting?.value ?? 300));
      const order = await tx.order.create({
        data: {
          orderNumber: `RSH-${randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()}`,
          customerName: input.customerName,
          phone: input.phone,
          email: input.email || null,
          address: input.address || null,
          area: input.area || null,
          notes: input.notes || null,
          fulfillment: input.fulfillment,
          paymentMethod: input.paymentMethod,
          subtotal,
          deliveryFee,
          total: subtotal + deliveryFee,
          items: { create: lines },
        },
      });

      for (const item of items) {
        const changed = await tx.product.updateMany({
          where: { id: item.productId, active: true, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (changed.count !== 1) throw new Error('نفدت الكمية المتاحة لأحد المنتجات. حاول مرة أخرى.');
        await tx.stockMovement.create({ data: { productId: item.productId, quantity: -item.quantity, reason: 'ORDER', note: order.orderNumber } });
      }
      return order;
    }, { isolationLevel: 'Serializable' });

    return NextResponse.json({ id: result.id, orderNumber: result.orderNumber, total: result.total, deliveryFee: result.deliveryFee }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'تعذر إنشاء الطلب.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
