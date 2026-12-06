import os
import re

studio_path = os.path.join(os.path.dirname(__file__), '..', 'src', 'components', 'admin', 'WebsiteContentStudio.tsx')
with open(studio_path, 'r', encoding='utf-8') as f:
    content = f.read()

print("Original content length:", len(content))

# Update handleSaveDynamicSections to support 'about'
if "pageType: 'careers' | 'news' | 'about'" not in content:
    content = content.replace(
        "const handleSaveDynamicSections = async (pageType: 'careers' | 'news') => {",
        "const handleSaveDynamicSections = async (pageType: 'careers' | 'news' | 'about') => {"
    )
    content = content.replace(
        "const pageLabel = pageType === 'careers' ? 'Careers Page (/career)' : 'News & Medical Camps (/news)'",
        "const pageLabel = pageType === 'careers' ? 'Careers Page (/career)' : pageType === 'news' ? 'News & Medical Camps (/news)' : 'About Us Page (/about)'"
    )
    print("Updated handleSaveDynamicSections signature and pageLabel")

# Update saveToLocalStorage to include about fields
if "aboutSections," not in content:
    content = content.replace(
        "        careerSections,\n        newsSections,",
        """        aboutSections,
        aboutTitleEn,
        aboutTitleUr,
        aboutHeritageHeadingEn,
        aboutHeritageHeadingUr,
        aboutHeritageBodyEn,
        aboutHeritageBodyUr,
        aboutPhcHeadingEn,
        aboutPhcHeadingUr,
        aboutHeroImage,
        careerTitleEn,
        careerTitleUr,
        careerExcerptEn,
        careerExcerptUr,
        careerHeroImage,
        newsTitleEn,
        newsTitleUr,
        newsExcerptEn,
        newsExcerptUr,
        newsBadgeEn,
        newsBadgeUr,
        careerSections,
        newsSections,"""
    )
    print("Added about and header fields to saveToLocalStorage")

# Update default values of aboutIntroEn & aboutIntroUr to authoritative 2006 story
old_intro_en = "const [aboutIntroEn, setAboutIntroEn] = useState('Alkhidmat Raazi Hospital Rawalpindi was founded in 2004 under Alkhidmat Foundation Pakistan to provide accessible, dignified, and quality medical treatment.')"
new_intro_en = "const [aboutIntroEn, setAboutIntroEn] = useState('Alkhidmat Raazi Hospital began its journey in 2006 with nothing more than a small OPD and a big dream to serve humanity. By the grace of Allah and the selfless support of generous donors, that humble beginning has today transformed into a 250-Bed healthcare institution, trusted and respected by all communities far and wide. At Raazi Hospital, healthcare is not a business — it is a service. Every medical facility is offered on a strictly cost-only, non-profit basis, ensuring that quality treatment remains within reach for all. The true soul of Raazi Hospital lies in its compassion: those who cannot afford treatment are never turned away. Instead, they are cared for Fi Sabeelillah, with dignity, mercy, and hope.')"

old_intro_ur = "const [aboutIntroUr, setAboutIntroUr] = useState('الخدمت راضی ہسپتال راولپنڈی ۲۰۰۴ میں قائم ہوا جس کا مقصد معیاری اور باوقار علاج ہر شہری تک پہنچانا ہے۔')"
new_intro_ur = "const [aboutIntroUr, setAboutIntroUr] = useState('الخدمت راضی ہسپتال نے ۲۰۰۶ میں ایک چھوٹے او پی ڈی اور انسانیت کی خدمت کے بڑے عزم کے ساتھ اپنے سفر کا آغاز کیا۔ اللہ تعالیٰ کے فضل و کرم اور مخیر حضرات کے بے لوث تعاون سے، یہ عاجزانہ شروعات آج ۲۵۰ بستروں کے ایک ایسے جدید ہسپتال میں تبدیل ہو چکی ہے جس پر دور و نزدیک کی تمام برادریاں بھرپور اعتماد کرتی ہیں۔ راضی ہسپتال میں علاج کوئی کاروبار نہیں بلکہ ایک خدمت ہے۔ ہر طبی سہولت بلا منافع، محض لاگت کی بنیاد پر فراہم کی جاتی ہے تاکہ معیاری علاج ہر خاص و عام کی پہنچ میں رہے۔ راضی ہسپتال کی اصل روح اس کے جذبۂ ہمدردی میں پنہاں ہے: علاج کے اخراجات برداشت نہ کر سکنے والوں کو کبھی مایوس نہیں لوٹایا جاتا، بلکہ انہیں فی سبیل اللہ عزت، شفقت اور امید کے ساتھ مکمل طبی نگہداشت فراہم کی جاتی ہے۔')"

if old_intro_en in content:
    content = content.replace(old_intro_en, new_intro_en)
    print("Updated aboutIntroEn default to 2006 story")
if old_intro_ur in content:
    content = content.replace(old_intro_ur, new_intro_ur)
    print("Updated aboutIntroUr default to 2006 Urdu story")

with open(studio_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Saved intermediate updates successfully.")

