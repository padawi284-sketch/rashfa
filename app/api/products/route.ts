import {NextResponse} from 'next/server';import {db} from '@/lib/prisma';
export async function GET(){const products=await db.product.findMany({where:{active:true},include:{category:true},orderBy:{createdAt:'desc'}});return NextResponse.json(products)}
