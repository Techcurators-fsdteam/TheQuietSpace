import { supabase } from "@/lib/supabse";
import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'retreat' or 'workshop'

    if (!type) {
      return NextResponse.json(
        { error: 'Type parameter is required' },
        { status: 400 }
      );
    }

    let wellnessPrograms = [];
    
    if (type === 'retreat') {
      // Fetch retreat titles from the database
      const { data, error } = await supabase
        .from('retreats')
        .select('title')
        .not('title', 'is', null)
        .order('title', { ascending: true });

      if (error) {
        console.error('Error fetching retreat titles:', error);
        return NextResponse.json(
          { error: 'Failed to fetch retreat titles' },
          { status: 500 }
        );
      }

      wellnessPrograms = data.map(item => item.title).filter(title => title && title.trim());
    } else if (type === 'workshop') {
      // Fetch workshop names from the database
      const { data, error } = await supabase
        .from('workshops')
        .select('name')
        .not('name', 'is', null)
        .order('name', { ascending: true });

      if (error) {
        console.error('Error fetching workshop names:', error);
        return NextResponse.json(
          { error: 'Failed to fetch workshop names' },
          { status: 500 }
        );
      }

      wellnessPrograms = data.map(item => item.name).filter(name => name && name.trim());
    } else {
      return NextResponse.json(
        { error: 'Invalid type. Must be "retreat" or "workshop"' },
        { status: 400 }
      );
    }

    return NextResponse.json(wellnessPrograms, {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Error in wellness programs API:', err);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
