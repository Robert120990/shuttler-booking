import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Search, Loader2, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { ImageUploader } from '../ui/ImageUploader';

import { citiesApi, countriesApi } from '../../api/endpoints';
import { getImageUrl } from '../../api/client';
import type { City, Country } from '../../types';

export const AdminCities = () => {
  const [cities, setCities] = useState<City[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCity, setEditingCity] = useState<City | null>(null);
  const [formData, setFormData] = useState({ name: '', slug: '', description: '', image_url: '', country_id: '', is_available: true });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [citiesRes, countriesRes] = await Promise.all([
        citiesApi.getAll(),
        countriesApi.getAll(),
      ]);
      setCities(citiesRes.data);
      setCountries(countriesRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (city?: City) => {
    if (city) {
      setEditingCity(city);
      setFormData({ 
        name: city.name, 
        slug: city.slug, 
        description: (city as any).description || '', 
        image_url: (city as any).image_url || '',
        country_id: (city as any).country_id || (city as any).country?.id || '',
        is_available: city.is_available !== 0 && city.is_available !== false,
      });
    } else {
      setEditingCity(null);
      setFormData({ name: '', slug: '', description: '', image_url: '', country_id: '', is_available: true });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingCity(null);
    setFormData({ name: '', slug: '', description: '', image_url: '', country_id: '', is_available: true });
  };

  const handleToggleAvailability = async (city: City) => {
    try {
      const currentAvailable = city.is_available !== 0 && city.is_available !== false;
      const newStatus = currentAvailable ? 0 : 1;
      setCities((prev) =>
        prev.map((c) => (c.id === city.id ? { ...c, is_available: newStatus } : c))
      );
      await citiesApi.toggleAvailability(city.id);
    } catch (err) {
      console.error('Error toggling city availability:', err);
      fetchData();
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      if (editingCity) {
        await citiesApi.update(editingCity.id, formData);
      } else {
        await citiesApi.create(formData);
      }
      await fetchData();
      handleCloseModal();
    } catch (error) {
      console.error('Error saving city:', error);
      alert('Error saving city. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this city?')) {
      try {
        await citiesApi.delete(id);
        await fetchData();
      } catch (error) {
        console.error('Error deleting city:', error);
        alert('Error deleting city. Please try again.');
      }
    }
  };

  const countryOptions = countries.map(c => ({ value: c.id, label: c.name }));
  
  const filteredCities = cities.filter((city) => {
    const matchesSearch = city.name.toLowerCase().includes(searchTerm.toLowerCase());
    const cityCountryId = (city as any).country_id || (city as any).country?.id || '';
    const matchesCountry = !countryFilter || cityCountryId === countryFilter;
    return matchesSearch && matchesCountry;
  });

  const getCountryName = (city: City) => {
    const countryId = (city as any).country_id || (city as any).country?.id;
    const country = countries.find(c => c.id === countryId);
    return country?.name || 'Unknown';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Ciudades</h1>
          <p className="text-slate-500 text-sm sm:text-base">Gestiona ciudades y ubicaciones</p>
        </div>
        <Button onClick={() => setShowModal(true)} className="w-full sm:w-auto">
          <Plus className="w-4 h-4 mr-2" />
          Agregar Ciudad
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search cities..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select
              options={[{ value: '', label: 'All Countries' }, ...countryOptions]}
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="w-full sm:w-48"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">City</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Country</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Slug</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-slate-500">Disponibilidad</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCities.map((city) => (
                  <tr key={city.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={getImageUrl((city as any).image_url)}
                          alt={city.name}
                          className="w-10 h-10 rounded-lg object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/images/cities/0a45d200-8afc-468a-a572-db3f8b37fdec.webp';
                          }}
                        />
                        <span className="font-medium text-slate-900">{city.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{getCountryName(city)}</td>
                    <td className="py-3 px-4 text-slate-600">{city.slug}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(city)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer shadow-xs ${
                          city.is_available !== 0 && city.is_available !== false
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-300'
                        }`}
                        title="Haz clic para activar o desactivar esta ciudad"
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            city.is_available !== 0 && city.is_available !== false ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                        />
                        {city.is_available !== 0 && city.is_available !== false ? 'Disponible' : 'No disponible'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handleOpenModal(city)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => handleDelete(city.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredCities.length === 0 && (
              <p className="text-center py-8 text-slate-500">No cities found</p>
            )}
          </div>
        </CardContent>
      </Card>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
          <Card className="w-full max-w-lg max-h-[90vh] flex flex-col my-auto shadow-2xl overflow-hidden animate-scale-in">
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800 py-3.5 px-6 flex-shrink-0">
              <CardTitle className="text-lg font-bold text-slate-900 dark:text-white">
                {editingCity ? 'Editar Ciudad' : 'Agregar Nueva Ciudad'}
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={handleCloseModal} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4 p-5 sm:p-6 overflow-y-auto flex-1 overscroll-contain">
              <Input 
                label="Nombre de la Ciudad" 
                placeholder="ej., San Salvador" 
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
              <Select 
                label="País" 
                options={[{ value: '', label: 'Seleccionar País' }, ...countryOptions]}
                value={formData.country_id}
                onChange={(e) => setFormData({ ...formData, country_id: e.target.value })}
              />
              <Input 
                label="Slug (Identificador URL)" 
                placeholder="ej., san-salvador" 
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
              />
              <Input 
                label="Descripción" 
                placeholder="Breve descripción turística de la ciudad" 
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
              <ImageUploader 
                label="Imagen de la Ciudad"
                type="city"
                value={formData.image_url}
                onChange={(url) => setFormData({ ...formData, image_url: url })}
              />
              <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                    Ciudad disponible
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formData.is_available ? 'Visible en selectores de búsqueda y listados públicos.' : 'Desactivada de la página pública (no aparecerá en búsquedas ni rutas).'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, is_available: !formData.is_available })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer focus:outline-none ${
                    formData.is_available ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      formData.is_available ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </CardContent>
            <div className="flex gap-3 p-4 sm:px-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex-shrink-0">
              <Button variant="outline" className="flex-1" onClick={handleCloseModal}>
                Cancelar
              </Button>
              <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold" onClick={handleSave} disabled={saving || !formData.name || !formData.country_id}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
                {saving ? 'Guardando...' : 'Guardar Ciudad'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
