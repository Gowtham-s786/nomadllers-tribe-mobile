import { supabase } from './supabase';
export type Trip={id:string;slug:string;title:string;destination:string;category:string;duration_label:string;difficulty:string;cover_image_url:string|null;short_description:string;starting_price_inr:number|null};
export async function getPublishedTrips():Promise<Trip[]> {
 if(!supabase) return [];
 const {data,error}=await supabase.from('trips').select('id,slug,title,destination,category,duration_label,difficulty,cover_image_url,short_description,starting_price_inr').eq('published',true).order('created_at',{ascending:false});
 if(error) throw error;
 return (data??[]) as Trip[];
}
export async function getTrip(id:string) {
 if(!supabase) return null;
 const {data,error}=await supabase.from('trips').select('*').eq('id',id).eq('published',true).single();
 if(error) throw error;
 return data;
}
