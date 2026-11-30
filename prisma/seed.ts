import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
const db = new PrismaClient();
async function main() {
 const cats = await Promise.all([
  ['مياه','water','💧'],['عصائر','juice','🍊'],['مشروبات غازية','soda','🥤'],['قهوة وشاي مثلج','coffee-tea','🧋'],['مشروبات الطاقة','energy','⚡'],['بدون سكر','zero-sugar','🌿'],['حزم وعروض','bundles','🎁'],['موسمي','seasonal','🍓']
 ].map(([name,slug,emoji])=>db.category.upsert({where:{slug},update:{},create:{name,slug,emoji}})));
 const products = [
  ['مياه معدنية 1.5 لتر','water-15','مياه نقية ومنعشة لكل يوم.',15,'WAT-150',80,0,true,false,false],
  ['مياه معدنية 600 مل','water-06','حجم عملي معاك في كل مكان.',8,'WAT-060',120,0,false,false,false],
  ['عصير برتقال طبيعي','orange-juice','طعم البرتقال المنعش.',32,'JUI-ORG',34,1,true,false,false],
  ['عصير مانجو','mango-juice','مانجو بطعم غني.',35,'JUI-MNG',22,1,true,false,false],
  ['كولا كلاسيك','cola-classic','مشروب غازي بارد ومنعش.',20,'SOD-COL',65,2,true,false,false],
  ['ليمون نعناع فوار','sparkling-mint','انتعاش الليمون والنعناع.',28,'SOD-MNT',28,2,false,false,false],
  ['آيس لاتيه','iced-latte','قهوة بالحليب جاهزة للشرب.',55,'COF-LAT',18,3,true,false,false],
  ['شاي خوخ مثلج','peach-tea','شاي مثلج بنكهة الخوخ.',30,'TEA-PCH',26,3,false,false,false],
  ['مشروب طاقة','energy-boost','دفعة نشاط في يومك.',42,'ENG-001',40,4,false,false,false],
  ['كولا زيرو','cola-zero','طعم الكولا بدون سكر.',20,'ZER-COL',45,5,true,false,true],
  ['باقة الانتعاش','refresh-pack','6 مشروبات متنوعة بسعر أوفر.',120,'BND-REF',15,6,true,false,false],
  ['عصير فراولة موسمي','strawberry-season','نكهة موسمية بطعم الفراولة.',38,'SEA-STR',12,7,false,true,false]
 ];
 for (const [name,slug,description,price,sku,stock,ci,featured,seasonal,sugarFree] of products as any[]) await db.product.upsert({where:{slug},update:{image:'/products/'+slug+'.jpg'},create:{name,slug,description,price,sku,stock,featured,seasonal,sugarFree,image:'/products/'+slug+'.jpg',categoryId:cats[ci].id}});
 const email=process.env.ADMIN_EMAIL||'admin@rashfa.local';
 await db.user.upsert({where:{email},update:{},create:{name:'مدير رشفة',email,passwordHash:await bcrypt.hash(process.env.ADMIN_PASSWORD||'ChangeMe123!',12),role:'ADMIN'}});
 await db.setting.upsert({where:{key:'delivery_fee'},update:{},create:{key:'delivery_fee',value:'25'}});
 await db.setting.upsert({where:{key:'free_delivery_threshold'},update:{},create:{key:'free_delivery_threshold',value:'300'}});
}
main().finally(()=>db.$disconnect());
