const fs = require('fs');
const path = require('path');

// 1. content-studio/route.ts
const csPath = path.join(__dirname, '..', 'src', 'app', 'api', 'admin', 'content-studio', 'route.ts');
let csContent = fs.readFileSync(csPath, 'utf8');

csContent = csContent.replace(
  `        const img = doc.imageUrl || doc.image_url || doc.photo || doc.portraitUrl\n        const cardImg = doc.cardImageUrl || doc.card_image_url\n        const docId = Number(doc.id)\n        const docSlug = typeof doc.slug === 'string' ? doc.slug.trim() : ''\n\n        if ((img || cardImg) && ((Number.isInteger(docId) && docId > 0) || docSlug)) {\n          try {\n            await query(\n              \`UPDATE doctors \n               SET image_url = COALESCE($1, image_url), \n                   card_image_url = COALESCE($2, card_image_url) \n               WHERE (id = $3 AND $3 > 0) OR (slug = $4 AND $4 != '');\`,\n              [img || null, cardImg || null, Number.isInteger(docId) && docId > 0 ? docId : -1, docSlug]\n            )\n          } catch (docSqlErr: any) {\n            console.warn('[Content Studio API] Doctor image DB sync warning:', docSqlErr?.message)\n          }\n        }`,
  `        const rawImg = doc.imageUrl !== undefined ? doc.imageUrl : (doc.image_url !== undefined ? doc.image_url : (doc.photo !== undefined ? doc.photo : doc.portraitUrl))\n        const cleanImg = typeof rawImg === 'string' && rawImg.trim() ? rawImg.trim() : null\n        const rawCard = doc.cardImageUrl !== undefined ? doc.cardImageUrl : doc.card_image_url\n        const cleanCard = typeof rawCard === 'string' && rawCard.trim() ? rawCard.trim() : null\n        const docId = Number(doc.id)\n        const docSlug = typeof doc.slug === 'string' ? doc.slug.trim() : ''\n\n        if ((Number.isInteger(docId) && docId > 0) || docSlug) {\n          try {\n            await query(\n              \`UPDATE doctors \n               SET image_url = $1, \n                   card_image_url = COALESCE($2, card_image_url) \n               WHERE (id = $3 AND $3 > 0) OR (slug = $4 AND $4 != '');\`,\n              [cleanImg, cleanCard, Number.isInteger(docId) && docId > 0 ? docId : -1, docSlug]\n            )\n          } catch (docSqlErr: any) {\n            console.warn('[Content Studio API] Doctor image DB sync warning:', docSqlErr?.message)\n          }\n        }`
);
fs.writeFileSync(csPath, csContent, 'utf8');

// 2. batch-save/route.ts
const bsPath = path.join(__dirname, '..', 'src', 'app', 'api', 'admin', 'schedule', 'batch-save', 'route.ts');
let bsContent = fs.readFileSync(bsPath, 'utf8');

if (!bsContent.includes("import { query } from '@/lib/appointments/db'")) {
  bsContent = `import { query } from '@/lib/appointments/db'\n` + bsContent;
}

bsContent = bsContent.replace(
  `        updatedIds.push(item.id)\n        try {\n          await syncDoctorOpdScheduleToClinicSessions(item.id)`,
  `        // Direct Synchronize doctor images into PostgreSQL \`doctors\` table\n        if (item.imageUrl !== undefined || item.cardImageUrl !== undefined) {\n          try {\n            const finalImg = typeof updateData.imageUrl === 'string' && updateData.imageUrl.trim() ? updateData.imageUrl.trim() : null\n            const finalCard = typeof updateData.cardImageUrl === 'string' && updateData.cardImageUrl.trim() ? updateData.cardImageUrl.trim() : null\n            await query(\n              \`UPDATE doctors \n               SET image_url = $1, card_image_url = COALESCE($2, card_image_url)\n               WHERE id = $3;\`,\n              [finalImg, finalCard, item.id]\n            )\n          } catch (sqlImgErr: any) {\n            console.warn('[batch-save] Direct SQL doctor image update warning:', sqlImgErr?.message)\n          }\n        }\n\n        updatedIds.push(item.id)\n        try {\n          await syncDoctorOpdScheduleToClinicSessions(item.id)`
);
fs.writeFileSync(bsPath, bsContent, 'utf8');

// 3. src/lib/cms/index.ts
const cmsPath = path.join(__dirname, '..', 'src', 'lib', 'cms', 'index.ts');
let cmsContent = fs.readFileSync(cmsPath, 'utf8');

cmsContent = cmsContent.replace(
  `      const img = match.imageUrl || match.image_url || match.portraitUrl || match.photo || null\n      const updated: any = {\n        ...doc,\n        imageUrl: img || doc.imageUrl,\n        portraitUrl: img || doc.portraitUrl,\n        hasImage: Boolean(img || doc.imageUrl || doc.portraitUrl),\n      }`,
  `      const hasStudioImg = 'imageUrl' in match || 'photo' in match || 'portraitUrl' in match\n      const rawImg = match.imageUrl ?? match.image_url ?? match.portraitUrl ?? match.photo ?? null\n      const img = typeof rawImg === 'string' && rawImg.trim() ? rawImg.trim() : null\n      const updated: any = {\n        ...doc,\n        imageUrl: hasStudioImg ? img : (img || doc.imageUrl),\n        portraitUrl: hasStudioImg ? img : (img || doc.portraitUrl),\n        hasImage: Boolean(hasStudioImg ? img : (img || doc.imageUrl || doc.portraitUrl)),\n      }`
);

cmsContent = cmsContent.replace(
  `  } else if (staticDoc?.portraitUrl && !staticDoc.portraitUrl.includes('demi') && !staticDoc.portraitUrl.includes('avatar')) {\n    photoUrl = staticDoc.portraitUrl\n    hasImage = true\n  } else if (staticDoc?.imageUrl && !staticDoc.imageUrl.includes('demi') && !staticDoc.imageUrl.includes('avatar')) {\n    photoUrl = staticDoc.imageUrl\n    hasImage = true\n  }`,
  `  } else if (staticDoc?.portraitUrl && !staticDoc.portraitUrl.includes('demi') && !staticDoc.portraitUrl.includes('avatar') && !staticDoc.portraitUrl.includes('dr-qurat-ul-ain-')) {\n    photoUrl = staticDoc.portraitUrl\n    hasImage = true\n  } else if (staticDoc?.imageUrl && !staticDoc.imageUrl.includes('demi') && !staticDoc.imageUrl.includes('avatar') && !staticDoc.imageUrl.includes('dr-qurat-ul-ain-')) {\n    photoUrl = staticDoc.imageUrl\n    hasImage = true\n  }`
);

fs.writeFileSync(cmsPath, cmsContent, 'utf8');

console.log('Successfully updated content-studio, batch-save, and cms/index.ts');

