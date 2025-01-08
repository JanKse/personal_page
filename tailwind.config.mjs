/** @type {import('tailwindcss').Config} */
export default {
	darkMode: 'selector',
	content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
	theme: {
		extend: {
			zIndex: {
				'999999999': '999999999',
			  }
		},
	
	},
	plugins: [require('tailwind-scrollbar-hide'),
			  require('@tailwindcss/typography')

	],
}
