import React from 'react';

interface SchemaOrgProps {
  type: 'Pharmacy' | 'Physician' | 'MedicalBusiness';
  data: {
    name: string;
    address: string;
    city: string;
    postalCode: string;
    phone: string;
    latitude?: number;
    longitude?: number;
    url?: string;
    image?: string;
    specialty?: string;
    priceRange?: string;
  };
}

export function SchemaOrg({ type, data }: SchemaOrgProps) {
  const schema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': type,
    name: data.name,
    image: data.image,
    telephone: data.phone,
    url: data.url,
    priceRange: data.priceRange || '€€',
    address: {
      '@type': 'PostalAddress',
      streetAddress: data.address,
      addressLocality: data.city,
      postalCode: data.postalCode,
      addressCountry: 'FR',
    },
  };

  if (data.latitude && data.longitude) {
    schema.geo = {
      '@type': 'GeoCoordinates',
      latitude: data.latitude,
      longitude: data.longitude,
    };
  }

  if (type === 'Physician' && data.specialty) {
    schema.medicalSpecialty = data.specialty;
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
