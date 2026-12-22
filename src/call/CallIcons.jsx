const paths = {
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  micOff: <><path d="M9 9v2a3 3 0 0 0 5 2.2M15 10V6a3 3 0 0 0-5.7-1.3M5 11a7 7 0 0 0 11.5 5.4M19 11a7 7 0 0 1-.6 2.8M12 18v3M4 4l16 16" /></>,
  cam: <><rect x="3" y="6" width="12" height="12" rx="3" /><path d="m15 11 6-3.5v9L15 13" /></>,
  camOff: <><path d="M6 6a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h6a3 3 0 0 0 2.6-1.5M10 6h2a3 3 0 0 1 3 3v2l6-3.5v9l-2-1.2M4 4l16 16" /></>,
  screen: <><rect x="3" y="4" width="18" height="13" rx="2.5" /><path d="M12 14V8m-2.5 2.5L12 8l2.5 2.5M8 21h8" /></>,
  hand: <path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11V4.5a1.5 1.5 0 0 1 3 0V11V5.5a1.5 1.5 0 0 1 3 0V12V8.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-12.6 4.2L3.6 14a1.5 1.5 0 0 1 2.4-1.8L7 13.5" />,
  chat: <path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />,
  layout: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><rect x="12.5" y="12" width="6" height="4.5" rx="1" /></>,
  full: <path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3" />,
  settings: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  leave: <path d="M3.5 15.5c-.8-.8-.9-2.300.1-3.100 4.900-4.200 11.900-4.200 16.800 0 1 .8.9 2.300.1 3.100l-.9.8c-.5.5-1.300.5-1.900.1l-2-1.400a1.500 1.500 0 0 1-.6-1.300v-1.200a11 11 0 0 0-6.200 0v1.200c0 .5-.200 1-.6 1.300l-2 1.400c-.6.4-1.400.4-1.900-.1Z" />,
}

function CallIcon({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill={name === 'leave' ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

export default CallIcon
