import Atelier from '../../../../components/Atelier';
import {locales,works,pick} from '../../../../components/data';
export const generateStaticParams=()=>locales.flatMap(lang=>works.map(w=>({lang,slug:w[0]})));
export async function generateMetadata({params}){const {lang,slug}=await params;let w=works.find(x=>x[0]===slug);return {title:pick(w[1],lang)+' | DAVIT',alternates:{canonical:'/'+lang+'/work/'+slug+'/',languages:Object.fromEntries(locales.map(l=>[l,'/'+l+'/work/'+slug+'/']))},openGraph:{images:['/img/'+w[3]+'.webp']}}}
export default async function Detail({params}){return <Atelier {...await params} mode="detail"/>}
