import { create } from 'zustand';
import { countriesApi } from '../api/endpoints';
import { isCountryUnavailable } from '../utils/shuttleTranslator';
import type { Country } from '../types';

interface CountryState {
  countries: Country[];
  availableCountries: Country[];
  loading: boolean;
  initialized: boolean;
  fetchCountries: () => Promise<void>;
}

export const useCountryStore = create<CountryState>((set, get) => ({
  countries: [],
  availableCountries: [],
  loading: false,
  initialized: false,
  fetchCountries: async () => {
    if (get().loading) return;
    try {
      set({ loading: true });
      const res = await countriesApi.getAll();
      const all: Country[] = res.data || [];
      const avail = all.filter((c: Country) => !isCountryUnavailable(c.description, c.is_available, c.name));
      set({ countries: all, availableCountries: avail, initialized: true });
    } catch (err) {
      console.error('Error fetching countries:', err);
      set({ initialized: true });
    } finally {
      set({ loading: false });
    }
  },
}));
