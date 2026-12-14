import React from 'react';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { DISCOVERY_FIELDS, CHALLENGES } from '../../utils/constants';

export function Discovery() {
  const { discovery, updateDiscovery, challenges, setState } = useStore();

  const toggleChallenge = (id: string, checked: boolean) => {
    const next = checked
      ? [...challenges, id]
      : challenges.filter((c: string) => c !== id);
    setState({ challenges: next });
  };

  return (
    <div>
      <div className="mb-4 text-sm text-gray-600">
        Modul ini memetakan kondisi aktual calon klien.
      </div>

      {DISCOVERY_FIELDS.map(sec => (
        <Card key={sec.sec} title={sec.sec}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sec.fields.map(f => {
              const value = (discovery as any)[f.k];
              if (f.t === 'select') {
                return (
                  <Select
                    key={f.k}
                    label={f.l}
                    options={(f as any).opts}
                    value={value || ''}
                    onChange={(e) => updateDiscovery(f.k, e.target.value)}
                  />
                );
              }
              if (f.t === 'area') {
                return (
                  <div key={f.k} className="flex flex-col gap-1 md:col-span-2">
                    <label className="text-xs font-semibold text-gray-600">{f.l}</label>
                    <textarea
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue/25 focus:border-blue"
                      rows={5}
                      value={value || ''}
                      onChange={(e) => updateDiscovery(f.k, e.target.value)}
                    />
                  </div>
                );
              }
              return (
                <Input
                  key={f.k}
                  label={f.l}
                  type={f.t === 'num' ? 'number' : 'text'}
                  value={value ?? ''}
                  onChange={(e) => updateDiscovery(f.k, f.t === 'num' ? Number(e.target.value) : e.target.value)}
                  min={(f as any).min}
                />
              );
            })}
          </div>
        </Card>
      ))}

      <Card title="Operational Challenges" hint="Tandai tantangan yang disebut klien">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {CHALLENGES.map(c => (
            <label key={c.id} className="flex items-start gap-2 p-2 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="checkbox"
                className="mt-1"
                checked={challenges.includes(c.id)}
                onChange={(e) => toggleChallenge(c.id, e.target.checked)}
              />
              <span className="text-sm">{c.label}</span>
            </label>
          ))}
        </div>
      </Card>
    </div>
  );
}