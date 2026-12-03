import { Marker, Tooltip, MapContainer, TileLayer, useMapEvents } from 'react-leaflet';
import '../../lib/leaflet-icons';
import { OSM_TILE_URL } from '../../config';
import 'leaflet/dist/leaflet.css';

function PickPoint({ onPick }) {
  useMapEvents({ click(event) { onPick(event.latlng.lat, event.latlng.lng); } });
  return null;
}

export default function LocationPicker({ latitude, longitude, onPick, readOnly = false }) {
  const selected = latitude !== '' && longitude !== '' && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude));
  const point = selected ? [Number(latitude), Number(longitude)] : [-13.16, -74.22];
  return <div><p>{readOnly ? 'Ubicación registrada del edificio. El punto no define su jurisdicción.' : 'Haz clic en el mapa para ubicar la sede. Puedes elegir otro punto antes de guardar. El punto no define su jurisdicción.'}</p>
    <MapContainer center={point} zoom={14} style={{ height: 300, width: '100%' }}>
      <TileLayer url={OSM_TILE_URL} attribution="© OpenStreetMap contributors" />
      {!readOnly && <PickPoint onPick={onPick} />}
      {selected && <Marker position={point}><Tooltip permanent>Edificio de la sede</Tooltip></Marker>}
    </MapContainer></div>;
}
