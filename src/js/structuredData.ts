const SITE = 'https://janksenak.dev';
const PERSON_ID = `${SITE}/#person`;

const person = {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: 'Jan Ksenak',
    alternateName: 'Ján Kseňak',
    url: `${SITE}/about/`,
    jobTitle: 'SW Automation Engineer',
    sameAs: [
        'https://www.linkedin.com/in/j%C3%A1n-kse%C5%88ak-a653181a1/',
        'https://github.com/JanKse',
        'https://x.com/KsenakJan',
        'https://www.instagram.com/janksenak',
    ],
};

const homeJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
        { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: 'Jan Ksenak', inLanguage: 'en', publisher: { '@id': PERSON_ID } },
        person,
    ],
};

const profileJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: `${SITE}/about/`,
    mainEntity: person,
};

interface Article {
    title: string;
    description: string;
    date: Date;
    path: string;
    image: string;
}

function articleJsonLd({ title, description, date, path, image }: Article) {
    const url = new URL(path, SITE).href;
    return {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: title,
        description,
        datePublished: date.toISOString(),
        image: new URL(image, SITE).href,
        url,
        mainEntityOfPage: url,
        inLanguage: 'en',
        author: person,
    };
}

// Escape "<" so content can never close the script element early.
function toJsonLd(data: Record<string, unknown>) {
    return JSON.stringify(data).replace(/</g, '\\u003c');
}

export { homeJsonLd, profileJsonLd, articleJsonLd, toJsonLd };
