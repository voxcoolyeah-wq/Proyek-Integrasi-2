import Icon from './Icon'
import { MOODS } from '../utils/moods'
import './MoodPicker.css'

function MoodPicker({ selected, onSelect }) {
  return (
    <div className="mood-picker" role="group" aria-label="Pilih suasana hati">
      {MOODS.map((mood) => (
        <button
          key={mood.value}
          type="button"
          className={selected === mood.value ? 'selected' : ''}
          aria-pressed={selected === mood.value}
          onClick={() => onSelect(mood.value)}
        >
          <Icon name={mood.icon} size={26} />
          {mood.value}
        </button>
      ))}
    </div>
  )
}

export default MoodPicker
