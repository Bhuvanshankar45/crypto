import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, TrendingUp, TrendingDown, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const AssetDetail = () => {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const [asset, setAsset] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [timeRange, setTimeRange] = useState('7');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssetDetail();
  }, [id, type]);

  useEffect(() => {
    fetchChartData();
  }, [id, type, timeRange]);

  const fetchAssetDetail = async () => {
    try {
      setLoading(true);
      if (type === 'crypto') {
        const response = await axios.get(`${API}/crypto/${id}`);
        setAsset({
          id: response.data.id,
          name: response.data.name,
          symbol: response.data.symbol.toUpperCase(),
          image: response.data.image?.large,
          current_price: response.data.market_data?.current_price?.usd,
          price_change_percentage_24h: response.data.market_data?.price_change_percentage_24h,
          market_cap: response.data.market_data?.market_cap?.usd,
          total_volume: response.data.market_data?.total_volume?.usd,
          high_24h: response.data.market_data?.high_24h?.usd,
          low_24h: response.data.market_data?.low_24h?.usd,
          description: response.data.description?.en
        });
      } else {
        // Mock stock detail
        const stocksRes = await axios.get(`${API}/stocks/markets`);
        const stock = stocksRes.data.find(s => s.id === id);
        if (stock) {
          setAsset({
            ...stock,
            high_24h: stock.current_price * 1.05,
            low_24h: stock.current_price * 0.95,
            description: `${stock.name} is a leading company in the technology sector.`
          });
        }
      }
    } catch (err) {
      console.error('Error fetching asset detail:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchChartData = async () => {
    try {
      const endpoint = type === 'crypto'
        ? `${API}/crypto/${id}/chart?days=${timeRange}`
        : `${API}/stocks/${id}/chart?days=${timeRange}`;
      
      const response = await axios.get(endpoint);
      const prices = response.data.prices;
      
      const formattedData = prices.map(([timestamp, price]) => ({
        time: new Date(timestamp).toLocaleDateString(),
        price: parseFloat(price.toFixed(2))
      }));
      
      setChartData(formattedData);
    } catch (err) {
      console.error('Error fetching chart data:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <p>Asset not found</p>
      </div>
    );
  }

  const priceChange = asset.price_change_percentage_24h || 0;
  const isPositive = priceChange >= 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Button
        data-testid="back-button"
        variant="ghost"
        onClick={() => navigate('/')}
        className="mb-6 hover:bg-primary/10"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Dashboard
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Chart Area - 2/3 */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-card/60 backdrop-blur-md border border-primary/20 rounded-lg p-6 shadow-xl shadow-primary/10">
            <div className="flex items-center gap-4 mb-6">
              {asset.image && (
                <img src={asset.image} alt={asset.name} className="w-16 h-16 rounded-full shadow-lg shadow-primary/30" />
              )}
              <div>
                <h1 className="text-3xl font-black tracking-tight">{asset.name}</h1>
                <p className="text-sm text-muted-foreground uppercase tracking-wider font-mono">
                  {asset.symbol}
                </p>
              </div>
            </div>

            <div className="mb-6">
              <div className="flex items-baseline gap-3 mb-2">
                <span className="text-4xl font-black font-mono tabular-nums" data-testid="asset-price">
                  ${asset.current_price?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <div className="flex items-center gap-2">
                  {isPositive ? (
                    <TrendingUp className="w-5 h-5 price-up" />
                  ) : (
                    <TrendingDown className="w-5 h-5 price-down" />
                  )}
                  <span
                    data-testid="asset-price-change"
                    className={`text-lg font-medium font-mono tabular-nums ${
                      isPositive ? 'price-up' : 'price-down'
                    }`}
                  >
                    {isPositive ? '+' : ''}{priceChange.toFixed(2)}%
                  </span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">24 hour change</p>
            </div>

            {/* Time Range Selector */}
            <div className="mb-6">
              <div className="flex gap-2" data-testid="time-range-selector">
                {['1', '7', '30', '365'].map(days => (
                  <Button
                    key={days}
                    data-testid={`time-${days}d-btn`}
                    variant={timeRange === days ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setTimeRange(days)}
                  >
                    {days === '1' ? '1D' : days === '7' ? '1W' : days === '30' ? '1M' : '1Y'}
                  </Button>
                ))}
              </div>
            </div>

            {/* Chart */}
            <div className="h-80" data-testid="price-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                  <XAxis
                    dataKey="time"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    domain={['auto', 'auto']}
                    tickFormatter={(value) => `$${value.toLocaleString()}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '6px'
                    }}
                    labelStyle={{ color: 'hsl(var(--foreground))' }}
                    formatter={(value) => [`$${value.toLocaleString()}`, 'Price']}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke={isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))'}
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Stats Sidebar - 1/3 */}
        <div className="space-y-6">
          <div className="bg-card/60 backdrop-blur-md border border-secondary/20 rounded-lg p-6 shadow-xl shadow-secondary/10">
            <h2 className="text-lg font-bold mb-4 text-secondary">Market Stats</h2>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Market Cap</p>
                <p className="text-xl font-black font-mono tabular-nums neon-text">
                  ${(asset.market_cap / 1e9).toFixed(2)}B
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">24h Volume</p>
                <p className="text-xl font-black font-mono tabular-nums neon-text">
                  ${(asset.total_volume / 1e9).toFixed(2)}B
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">24h High</p>
                <p className="text-xl font-black font-mono tabular-nums neon-text">
                  ${asset.high_24h?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">24h Low</p>
                <p className="text-xl font-black font-mono tabular-nums neon-text">
                  ${asset.low_24h?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </div>

          {asset.description && (
            <div className="bg-card/60 backdrop-blur-md border border-border rounded-lg p-6 shadow-xl">
              <h2 className="text-lg font-bold mb-4">About</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {asset.description.split('. ')[0]}.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};