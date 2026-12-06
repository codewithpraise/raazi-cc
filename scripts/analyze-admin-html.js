import fs from 'fs'

const html = fs.readFileSync('scratch/admin-dashboard-rendered.html', 'utf8')
console.log('Includes login:', html.includes('login') || html.includes('Sign In'))
console.log('Contains card:', html.includes('card'))
console.log('Theme in html:', html.match(/data-theme="[^"]*"/g))
console.log('Head title:', html.match(/<title>([^<]*)<\/title>/))
