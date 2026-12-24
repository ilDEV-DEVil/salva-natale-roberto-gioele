import { resolveText } from '../utils/storyText';
import './ItemIcon.css';

const ItemIcon = ({ item }) => (
  <div className="item-icon">
    {item.image && (
      <img src={item.image} alt={resolveText(item.name) || ''} className="item-image" />
    )}
    {item.name && <div className="item-caption">{resolveText(item.name)}</div>}
  </div>
);

export default ItemIcon;
