import { Show } from '../types';

const BASE_URL = 'https://api.tvmaze.com';
const CACHE_KEY = 'binaire_movie_cache';

export async function fetchShows(page: number = 0): Promise<Show[]> {
  try {
    const response = await fetch(`${BASE_URL}/shows?page=${page}`);
    if (!response.ok) throw new Error('Failed to fetch shows');
    const data = await response.json();
    
    // Cache the first page for offline use
    if (page === 0) {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    }
    
    return data;
  } catch (error) {
    console.error('API Fetch Error:', error);
    // Return cached data if offline
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) return JSON.parse(cached);
    return [];
  }
}

export async function searchShows(query: string): Promise<Show[]> {
  try {
    const response = await fetch(`${BASE_URL}/search/shows?q=${query}`);
    if (!response.ok) throw new Error('Failed to search shows');
    const data = await response.json();
    return data.map((item: any) => item.show);
  } catch (error) {
    console.error('API Search Error:', error);
    return [];
  }
}

export async function fetchShowById(id: string): Promise<Show | null> {
  try {
    const response = await fetch(`${BASE_URL}/shows/${id}`);
    if (!response.ok) throw new Error('Failed to fetch show');
    return await response.json();
  } catch (error) {
    console.error('API Fetch ID Error:', error);
    return null;
  }
}
