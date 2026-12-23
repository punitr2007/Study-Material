import React from 'react';
import { ChevronRight } from 'lucide-react';
import { DESTINATIONS, type Destination } from '../destinations';

export const DestinationRows: React.FC<{ items: Destination[] }> = ({ items }) => (
  <ul className="rows">
    {items.map((d) => (
      <li key={d.view}>
        <a className="row-link" href={`#/${d.view}`}>
          <div>
            <strong>{d.label}</strong>
            <span>{d.note}</span>
          </div>
          <ChevronRight size={18} aria-hidden="true" />
        </a>
      </li>
    ))}
  </ul>
);

export const HubView: React.FC<{ group: Destination['group'] }> = ({ group }) => (
  <div className="view">
    <header className="view-head">
      <h1>{group === 'study' ? 'Study' : 'Tools'}</h1>
    </header>
    <section className="panel">
      <DestinationRows items={DESTINATIONS.filter((d) => d.group === group)} />
    </section>
  </div>
);
