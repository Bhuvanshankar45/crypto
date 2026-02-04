import React from 'react';
import { TrendingUp, TrendingDown, Star } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from './ui/button';

export const AssetCard = ({ asset, isFavorite, onToggleFavorite, assetType }) => {
  const navigate = useNavigate();
  const priceChange = asset.price_change_percentage_24h || 0;
  const isPositive = priceChange >= 0;

  const handleCardClick = (e) => {
    if (e.target.closest('button')) return;
    navigate(`/asset/${assetType}/${asset.id}`);
  };

  return (
    <div
      data-testid={`asset-card-${asset.id}`}
      onClick={handleCardClick}
      className="asset-card bg-card border border-border rounded-lg p-6 cursor-pointer hover:shadow-md"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          {asset.image && (
            <img
              src={asset.image}
              alt={asset.name}
              className="w-10 h-10 rounded-full"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          )}
          <div>
            <h3 className="font-bold text-base tracking-tight">{asset.name}</h3>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-mono">
              {asset.symbol}
            </p>
          </div>
        </div>
        <Button
          data-testid={`favorite-btn-${asset.id}`}
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(asset);
          }}
        >
          <Star
            className={`w-4 h-4 ${
              isFavorite ? 'fill-yellow-500 text-yellow-500' : 'text-muted-foreground'
            }`}
          />
        </Button>
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-black font-mono tabular-nums" data-testid={`price-${asset.id}`}>
            ${asset.current_price?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isPositive ? (
            <TrendingUp className="w-4 h-4 price-up" />
          ) : (
            <TrendingDown className="w-4 h-4 price-down" />
          )}
          <span
            data-testid={`price-change-${asset.id}`}
            className={`text-sm font-medium font-mono tabular-nums ${
              isPositive ? 'price-up' : 'price-down'
            }`}
          >
            {isPositive ? '+' : ''}{priceChange.toFixed(2)}%
          </span>
          <span className="text-xs text-muted-foreground">24h</span>
        </div>

        <div className="pt-2 border-t border-border mt-4 space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground uppercase tracking-wider">Market Cap</span>
            <span className="font-mono tabular-nums font-medium">
              ${(asset.market_cap / 1e9).toFixed(2)}B
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground uppercase tracking-wider">Volume 24h</span>
            <span className="font-mono tabular-nums font-medium">
              ${(asset.total_volume / 1e9).toFixed(2)}B
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};