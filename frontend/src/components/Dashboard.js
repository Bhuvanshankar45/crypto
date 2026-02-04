import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { AssetCard } from './AssetCard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Alert, AlertDescription } from './ui/alert';
import { Loader2 } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const Dashboard = ({ searchQuery }) => {
  const [cryptoAssets, setCryptoAssets] = useState([]);
  const [stockAssets, setStockAssets] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [cryptoRes, stocksRes, favRes] = await Promise.all([
        axios.get(`${API}/crypto/markets?limit=20`),
        axios.get(`${API}/stocks/markets`),
        axios.get(`${API}/favorites`)
      ]);

      setCryptoAssets(cryptoRes.data);
      setStockAssets(stocksRes.data);
      setFavorites(favRes.data);
      setError(null);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load market data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const isFavorite = (assetId) => {
    return favorites.some(fav => fav.asset_id === assetId);
  };

  const toggleFavorite = async (asset, assetType) => {
    try {
      if (isFavorite(asset.id)) {
        await axios.delete(`${API}/favorites/${asset.id}`);
        setFavorites(prev => prev.filter(fav => fav.asset_id !== asset.id));
      } else {
        const response = await axios.post(`${API}/favorites`, {
          asset_id: asset.id,
          asset_type: assetType,
          symbol: asset.symbol,
          name: asset.name
        });
        setFavorites(prev => [...prev, response.data]);
      }
    } catch (err) {
      console.error('Error toggling favorite:', err);
    }
  };

  const filterAssets = (assets) => {
    if (!searchQuery) return assets;
    return assets.filter(asset =>
      asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.symbol.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  const getFavoriteAssets = () => {
    const favIds = favorites.map(f => f.asset_id);
    const allAssets = [...cryptoAssets, ...stockAssets];
    return allAssets.filter(asset => favIds.includes(asset.id));
  };

  if (loading && cryptoAssets.length === 0) {
    return (
      <div data-testid="loading-state" className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {error && (
        <Alert className="mb-6" variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList data-testid="asset-tabs" className="mb-8">
          <TabsTrigger value="all" data-testid="tab-all">All Assets</TabsTrigger>
          <TabsTrigger value="crypto" data-testid="tab-crypto">Crypto</TabsTrigger>
          <TabsTrigger value="stocks" data-testid="tab-stocks">Stocks</TabsTrigger>
          <TabsTrigger value="favorites" data-testid="tab-favorites">
            Favorites ({favorites.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" data-testid="all-assets-grid">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filterAssets([...cryptoAssets, ...stockAssets]).map(asset => {
              const assetType = cryptoAssets.find(c => c.id === asset.id) ? 'crypto' : 'stock';
              return (
                <AssetCard
                  key={asset.id}
                  asset={asset}
                  assetType={assetType}
                  isFavorite={isFavorite(asset.id)}
                  onToggleFavorite={(a) => toggleFavorite(a, assetType)}
                />
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="crypto" data-testid="crypto-assets-grid">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filterAssets(cryptoAssets).map(asset => (
              <AssetCard
                key={asset.id}
                asset={asset}
                assetType="crypto"
                isFavorite={isFavorite(asset.id)}
                onToggleFavorite={(a) => toggleFavorite(a, 'crypto')}
              />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="stocks" data-testid="stocks-assets-grid">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filterAssets(stockAssets).map(asset => (
              <AssetCard
                key={asset.id}
                asset={asset}
                assetType="stock"
                isFavorite={isFavorite(asset.id)}
                onToggleFavorite={(a) => toggleFavorite(a, 'stock')}
              />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="favorites" data-testid="favorites-assets-grid">
          {favorites.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No favorites yet. Star some assets to add them here!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {filterAssets(getFavoriteAssets()).map(asset => {
                const assetType = cryptoAssets.find(c => c.id === asset.id) ? 'crypto' : 'stock';
                return (
                  <AssetCard
                    key={asset.id}
                    asset={asset}
                    assetType={assetType}
                    isFavorite={true}
                    onToggleFavorite={(a) => toggleFavorite(a, assetType)}
                  />
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};