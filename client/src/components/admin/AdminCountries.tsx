import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Search, Loader2, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { ImageUploader } from '../ui/ImageUploader';
import { countriesApi } from '../../api/endpoints';
import { getImageUrl } from '../../api/client';
import type { Country } from '../../types';

export const AdminCountries = () => {
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCountry, setEditingCountry] = useState<Country | null>(null);
  const [formData, setFormData] = useState({ name: '', slug: '', description: '', image_url: '', is_available: true });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCountries();
  }, []);

  const fetchCountries = async () => {
    try {
      setLoading(true);
      const response = await countriesApi.getAll();
      setCountries(response.data);
    } catch (error) {
      console.error('Error fetching countries:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (country?: Country) => {
    if (country) {
      setEditingCountry(country);
      setFormData({
        name: country.name,
        slug: country.slug,
        description: country.description || '',
        image_url: country.image_url || '',
        is_available: country.is_available !== 0 && country.is_available !== false,
      });
    } else {
      setEditingCountry(null);
      setFormData({ name: '', slug: '', description: '', image_url: '', is_available: true });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingCountry(null);
    setFormData({ name: '', slug: '', description: '', image_url: '', is_available: true });
  };

  const handleToggleAvailability = async (country: Country) => {
    try {
      const currentAvailable = country.is_available !== 0 && country.is_available !== false;
      const newStatus = currentAvailable ? 0 : 1;
      setCountries((prev) =>
        prev.map((c) => (c.id === country.id ? { ...c, is_available: newStatus } : c))
      );
      await countriesApi.toggleAvailability(country.id);
    } catch (err) {
      console.error('Error toggling country availability:', err);
      fetchCountries();
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      if (editingCountry) {
        await countriesApi.update(editingCountry.id, formData);
      } else {
        await countriesApi.create(formData);
      }
      await fetchCountries();
      handleCloseModal();
    } catch (error) {
      console.error('Error saving country:', error);
      alert('Error saving country. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this country?')) {
      try {
        await countriesApi.delete(id);
        await fetchCountries();
      } catch (error) {
        console.error('Error deleting country:', error);
        alert('Error deleting country. Please try again.');
      }
    }
  };

  const filteredCountries = countries.filter((country) =>
    country.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Países</h1>
          <p className="text-slate-500 text-sm sm:text-base">Gestiona países y destinos</p>
        </div>
        <Button onClick={() => handleOpenModal()} className="w-full sm:w-auto">
          <Plus className="w-4 h-4 mr-2" />
          Agregar País
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search countries..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-500 dark:text-slate-400">Country</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-500 dark:text-slate-400">Slug</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-500 dark:text-slate-400">Description</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-slate-500 dark:text-slate-400">Disponibilidad</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-slate-500 dark:text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCountries.map((country) => (
                  <tr key={country.id} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img src={getImageUrl(country.image_url)} alt={country.name} className="w-10 h-10 rounded-lg object-cover" />
                        <span className="font-medium text-slate-900 dark:text-white">{country.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{country.slug}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-xs truncate">{country.description}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(country)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer shadow-xs ${
                          country.is_available !== 0 && country.is_available !== false
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-300'
                        }`}
                        title="Haz clic para alternar disponibilidad"
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            country.is_available !== 0 && country.is_available !== false ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                        />
                        {country.is_available !== 0 && country.is_available !== false ? 'Disponible' : 'No disponible'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handleOpenModal(country)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/30" onClick={() => handleDelete(country.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredCountries.length === 0 && (
              <p className="text-center py-8 text-slate-500 dark:text-slate-400">No countries found</p>
            )}
          </div>
        </CardContent>
      </Card>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
          <Card className="w-full max-w-lg max-h-[90vh] flex flex-col my-auto shadow-2xl overflow-hidden animate-scale-in">
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800 py-3.5 px-6 flex-shrink-0">
              <CardTitle className="text-lg font-bold text-slate-900 dark:text-white">
                {editingCountry ? 'Editar País' : 'Agregar Nuevo País'}
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={handleCloseModal} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4 p-5 sm:p-6 overflow-y-auto flex-1 overscroll-contain">
              <Input 
                label="Nombre del País" 
                placeholder="ej., Honduras" 
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
              <Input 
                label="Slug (Identificador URL)" 
                placeholder="ej., honduras" 
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
              />
              <Input 
                label="Descripción" 
                placeholder="Breve descripción del país y atractivos" 
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
              <ImageUploader
                type="country"
                value={formData.image_url}
                onChange={(url) => setFormData({ ...formData, image_url: url })}
                label="Imagen del País"
              />
              <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                    País disponible
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formData.is_available ? 'Visible en el carrusel, menús y búsquedas públicas.' : 'Oculto de la página pública (no aparecerá en carrusel, menús ni listados).'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, is_available: !formData.is_available })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none cursor-pointer ${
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
              <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold" onClick={handleSave} disabled={saving || !formData.name || !formData.slug}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
                {saving ? 'Guardando...' : 'Guardar País'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
