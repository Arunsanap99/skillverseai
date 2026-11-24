import React from 'react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardTitle, CardDescription } from '../components/ui/Card';
import { Sparkles, ArrowLeft, Layers } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';

export const PlaceholderPage = ({
  moduleName,
  category,
  description,
  plannedPhase,
  features = [],
}) => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <PageHeader
        title={moduleName}
        description={description}
        breadcrumbs={[
          { label: category },
          { label: moduleName },
        ]}
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/app/dashboard')}
            icon={<ArrowLeft className="w-4 h-4" />}
          >
            Back to Dashboard
          </Button>
        }
      />

      <Card className="p-6 border-emerald-500/20 bg-gradient-to-br from-app-card to-emerald-500/5">
        <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
          <Layers className="w-4 h-4 text-emerald-400" />
          <span>{category} · {plannedPhase}</span>
        </div>

        <h2 className="text-xl font-bold text-app-text tracking-tight">
          {moduleName} Workspace
        </h2>

        <p className="text-xs sm:text-sm text-app-muted mt-2 max-w-2xl leading-relaxed">
          {description}
        </p>

        {features.length > 0 && (
          <div className="mt-6 pt-5 border-t border-app-border">
            <h4 className="text-xs font-bold text-app-text uppercase tracking-wider mb-3">
              Planned Capabilities:
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {features.map((feat) => (
                <div
                  key={feat}
                  className="p-3 rounded-xl bg-app-input border border-app-border flex items-center gap-2.5 text-xs text-app-text"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
