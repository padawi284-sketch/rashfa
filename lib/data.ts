import { db } from './prisma';
export async function getStoreData() {
  const [categories, products] = await Promise.all([
    db.category.findMany({ orderBy: { name: 'asc' } }),
    db.product.findMany({ where: { active: true }, include: { category: true }, orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }] })
  ]);
  return { categories, products };
}
