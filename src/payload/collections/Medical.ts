import type { CollectionConfig } from 'payload'
import { verificationFields, slugField } from './shared/fields'
import { revalidateCollection } from '../hooks/revalidation'
import { canReadPublishedOrStaff, isContentAdminOrAbove, isSuperAdmin } from '../access/roles'

export const Departments: CollectionConfig = {
  slug: 'departments',
  labels: { singular: 'Department', plural: 'Departments' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'headOfDepartment', 'isActive'],
    group: 'Medical Staff',
    description: 'Official clinical departments of Al-Khidmat Raazi Hospital.',
  },
  access: {
    read: canReadPublishedOrStaff,
    create: isContentAdminOrAbove,
    update: isContentAdminOrAbove,
    delete: isSuperAdmin,
  },
  versions: { drafts: true },
  hooks: {
    ...revalidateCollection((doc) => ['/departments', `/departments/${doc.slug}`], 'departments'),
    afterRead: [
      ({ doc, req }) => {
        if (!req?.user && doc && typeof doc.name === 'object' && doc.name !== null) {
          doc.name = doc.name.en || doc.name.ur || doc.slug || 'Department'
        }
        return doc
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', label: 'Department Name (English)', required: true, localized: true },
    { name: 'nameUrdu', type: 'text', label: 'Department Name (اردو)' },
    slugField('name'),
    { name: 'icon', type: 'text', label: 'Icon Name (Lucide)', admin: { description: 'e.g. "heart", "brain", "eye"' } },
    { name: 'color', type: 'text', label: 'Accent Color (hex)', admin: { description: 'Optional department color for UI' } },
    { name: 'facility', type: 'relationship', relationTo: 'facilities', label: 'Primary Facility' },
    { name: 'headOfDepartment', type: 'relationship', relationTo: 'doctors', label: 'Head of Department' },
    { name: 'description', type: 'richText', label: 'Description (English)', localized: true },
    { name: 'shortDescription', type: 'textarea', label: 'Short Description (English)', localized: true },
    { name: 'heroImage', type: 'upload', relationTo: 'media', label: 'Hero Image' },
    { name: 'isActive', type: 'checkbox', label: 'Active / Publicly Visible', defaultValue: false },
    { name: 'sortOrder', type: 'number', label: 'Sort Order', defaultValue: 100 },
    ...verificationFields,
  ],
}

export const Specialties: CollectionConfig = {
  slug: 'specialties',
  labels: { singular: 'Specialty', plural: 'Specialties' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug'],
    group: 'Medical Staff',
  },
  access: {
    read: () => true,
    create: isContentAdminOrAbove,
    update: isContentAdminOrAbove,
    delete: isSuperAdmin,
  },
  hooks: {
    afterRead: [
      ({ doc, req }) => {
        if (!req?.user && doc && typeof doc.name === 'object' && doc.name !== null) {
          doc.name = doc.name.en || doc.name.ur || doc.slug || 'Specialty'
        }
        return doc
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', label: 'Specialty (English)', required: true, localized: true },
    { name: 'nameUrdu', type: 'text', label: 'Specialty (اردو)' },
    slugField('name'),
    {
      name: 'aliases',
      type: 'array',
      label: 'Search Aliases (layperson terms)',
      admin: { description: 'e.g. for "Cardiology": heart doctor, heart specialist, دل کا ڈاکٹر' },
      fields: [
        { name: 'alias', type: 'text', label: 'Alias Term', required: true },
        { name: 'language', type: 'select', label: 'Language', options: [
          { label: 'English', value: 'en' },
          { label: 'Urdu', value: 'ur' },
        ]},
      ],
    },
    { name: 'isActive', type: 'checkbox', label: 'Active', defaultValue: true },
  ],
}

export const Buildings: CollectionConfig = {
  slug: 'buildings',
  labels: { singular: 'Building', plural: 'Buildings' },
  admin: { useAsTitle: 'name', group: 'Locations' },
  access: { read: () => true },
  fields: [
    { name: 'name', type: 'text', label: 'Building Name (English)', required: true, localized: true },
    { name: 'nameUrdu', type: 'text', label: 'Building Name (اردو)' },
    slugField('name'),
    { name: 'facility', type: 'relationship', relationTo: 'facilities', label: 'Facility', required: true },
    { name: 'label', type: 'text', label: 'Short Label (e.g. Block A)' },
    { name: 'floorCount', type: 'number', label: 'Number of Floors' },
    { name: 'description', type: 'textarea', label: 'Description' },
    { name: 'image', type: 'upload', relationTo: 'media', label: 'Building Image' },
    { name: 'isActive', type: 'checkbox', label: 'Active', defaultValue: true },
    ...verificationFields,
  ],
}

export const Floors: CollectionConfig = {
  slug: 'floors',
  labels: { singular: 'Floor', plural: 'Floors' },
  admin: { useAsTitle: 'name', group: 'Locations' },
  access: { read: () => true },
  fields: [
    { name: 'name', type: 'text', label: 'Floor Name (English)', required: true },
    { name: 'nameUrdu', type: 'text', label: 'Floor Name (اردو)' },
    { name: 'number', type: 'number', label: 'Floor Number (0 = Ground)', required: true },
    { name: 'building', type: 'relationship', relationTo: 'buildings', label: 'Building', required: true },
    { name: 'floorPlanImage', type: 'upload', relationTo: 'media', label: 'Floor Plan Image' },
    { name: 'landmarks', type: 'textarea', label: 'Key Landmarks / Navigation Points' },
    { name: 'isActive', type: 'checkbox', label: 'Active', defaultValue: true },
  ],
}

export const Rooms: CollectionConfig = {
  slug: 'rooms',
  labels: { singular: 'Room', plural: 'Rooms' },
  admin: { useAsTitle: 'name', group: 'Locations' },
  access: { read: () => true },
  fields: [
    { name: 'name', type: 'text', label: 'Room Name', required: true },
    { name: 'roomNumber', type: 'text', label: 'Room Number' },
    { name: 'floor', type: 'relationship', relationTo: 'floors', label: 'Floor', required: true },
    {
      name: 'roomType',
      type: 'select',
      label: 'Room Type',
      options: [
        { label: 'Consultation Room', value: 'consultation' },
        { label: 'OPD Clinic', value: 'opd' },
        { label: 'Emergency', value: 'emergency' },
        { label: 'Lab', value: 'lab' },
        { label: 'Imaging / Radiology', value: 'radiology' },
        { label: 'Pharmacy', value: 'pharmacy' },
        { label: 'Ward', value: 'ward' },
        { label: 'ICU', value: 'icu' },
        { label: 'Operating Theatre', value: 'ot' },
        { label: 'Reception / Registration', value: 'reception' },
        { label: 'Waiting Area', value: 'waiting' },
        { label: 'Other', value: 'other' },
      ],
    },
    { name: 'service', type: 'relationship', relationTo: 'services', label: 'Associated Service' },
    { name: 'department', type: 'relationship', relationTo: 'departments', label: 'Associated Department' },
    { name: 'coordinateX', type: 'number', label: 'Floor Plan X Coordinate (%)' },
    { name: 'coordinateY', type: 'number', label: 'Floor Plan Y Coordinate (%)' },
    { name: 'isActive', type: 'checkbox', label: 'Active', defaultValue: true },
    ...verificationFields,
  ],
}

export const Services: CollectionConfig = {
  slug: 'services',
  labels: { singular: 'Service', plural: 'Services' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'category', 'department', 'isActive'],
    group: 'Medical Staff',
    description: 'Hospital services, diagnostic procedures, and treatment offerings.',
  },
  access: {
    read: canReadPublishedOrStaff,
    create: isContentAdminOrAbove,
    update: isContentAdminOrAbove,
    delete: isSuperAdmin,
  },
  versions: { drafts: true },
  hooks: {
    ...revalidateCollection((doc) => ['/services', `/services/${doc.slug}`, '/'], 'services'),
    afterRead: [
      ({ doc, req }) => {
        if (!req?.user && doc && typeof doc.name === 'object' && doc.name !== null) {
          doc.name = doc.name.en || doc.name.ur || doc.slug || 'Service'
        }
        return doc
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', label: 'Service Name (English)', required: true, localized: true },
    { name: 'nameUrdu', type: 'text', label: 'Service Name (اردو)' },
    slugField('name'),
    {
      name: 'category',
      type: 'select',
      label: 'Service Category',
      options: [
        { label: 'Cardiology', value: 'cardiology' },
        { label: 'Diagnostic / Imaging', value: 'diagnostic' },
        { label: 'Laboratory', value: 'laboratory' },
        { label: 'Surgery', value: 'surgery' },
        { label: 'Pediatrics', value: 'pediatrics' },
        { label: 'Obstetrics & Gynaecology', value: 'obs_gynae' },
        { label: 'Orthopedics', value: 'orthopedics' },
        { label: 'Dermatology', value: 'dermatology' },
        { label: 'Neurology', value: 'neurology' },
        { label: 'Psychiatry', value: 'psychiatry' },
        { label: 'Ophthalmology', value: 'ophthalmology' },
        { label: 'ENT', value: 'ent' },
        { label: 'Dental', value: 'dental' },
        { label: 'Physiotherapy', value: 'physiotherapy' },
        { label: 'Emergency', value: 'emergency' },
        { label: 'General Medicine', value: 'general_medicine' },
        { label: 'Other', value: 'other' },
      ],
    },
    { name: 'department', type: 'relationship', relationTo: 'departments', label: 'Department' },
    { name: 'doctors', type: 'relationship', relationTo: 'doctors', hasMany: true, label: 'Associated Doctors' },
    { name: 'facility', type: 'relationship', relationTo: 'facilities', label: 'Facility' },
    { name: 'building', type: 'relationship', relationTo: 'buildings', label: 'Building' },
    { name: 'floor', type: 'relationship', relationTo: 'floors', label: 'Floor' },
    { name: 'room', type: 'relationship', relationTo: 'rooms', label: 'Room' },
    { name: 'shortDescription', type: 'textarea', label: 'Short Description (English)', localized: true },
    { name: 'description', type: 'richText', label: 'Full Description', localized: true },
    {
      name: 'patientInfo',
      type: 'group',
      label: 'Patient Information',
      fields: [
        { name: 'appointmentRequired', type: 'select', label: 'Appointment', options: [
          { label: 'Required', value: 'required' },
          { label: 'Recommended', value: 'recommended' },
          { label: 'Walk-in welcome', value: 'walk_in' },
          { label: 'Emergency only', value: 'emergency' },
          { label: 'Call to confirm', value: 'call_to_confirm' },
        ]},
        { name: 'whatToBring', type: 'richText', label: 'What to Bring', localized: true },
        { name: 'preparation', type: 'richText', label: 'Preparation Instructions', localized: true },
        { name: 'availabilityNote', type: 'textarea', label: 'Availability Note', localized: true },
        { name: 'priceDisplay', type: 'checkbox', label: 'Show price publicly', defaultValue: false },
        { name: 'price', type: 'text', label: 'Price (only if priceDisplay is true)' },
      ],
    },
    { name: 'heroImage', type: 'upload', relationTo: 'media', label: 'Hero Image' },
    { name: 'isActive', type: 'checkbox', label: 'Active / Publicly Visible', defaultValue: false },
    { name: 'sortOrder', type: 'number', label: 'Sort Order', defaultValue: 100 },
    ...verificationFields,
  ],
}

export const ContactPoints: CollectionConfig = {
  slug: 'contact-points',
  labels: { singular: 'Contact Point', plural: 'Contact Points' },
  admin: { useAsTitle: 'label', group: 'Settings' },
  access: { read: () => true },
  fields: [
    { name: 'label', type: 'text', label: 'Label', required: true },
    { name: 'labelUrdu', type: 'text', label: 'Label (اردو)' },
    { name: 'type', type: 'select', label: 'Type', options: [
      { label: 'Phone', value: 'phone' },
      { label: 'Email', value: 'email' },
      { label: 'WhatsApp', value: 'whatsapp' },
      { label: 'Address', value: 'address' },
      { label: 'Social', value: 'social' },
    ]},
    { name: 'value', type: 'text', label: 'Value (number/email/URL)', required: true },
    { name: 'facility', type: 'relationship', relationTo: 'facilities', label: 'Facility (if specific)' },
    { name: 'isEmergency', type: 'checkbox', label: 'Is Emergency Contact', defaultValue: false },
    { name: 'isActive', type: 'checkbox', label: 'Active', defaultValue: true },
    ...verificationFields,
  ],
}

export const SearchAliases: CollectionConfig = {
  slug: 'search-aliases',
  labels: { singular: 'Search Alias', plural: 'Search Aliases' },
  admin: { useAsTitle: 'term', group: 'Settings', description: 'Layperson search terms that map to official departments/services. Powers the intelligent search without AI.' },
  access: { read: () => true },
  fields: [
    { name: 'term', type: 'text', label: 'Layperson Term', required: true, index: true },
    { name: 'language', type: 'select', label: 'Language', options: [{ label: 'English', value: 'en' }, { label: 'Urdu', value: 'ur' }], required: true },
    { name: 'targetType', type: 'select', label: 'Target Type', options: [
      { label: 'Department', value: 'department' },
      { label: 'Service', value: 'service' },
      { label: 'Doctor', value: 'doctor' },
      { label: 'Facility', value: 'facility' },
    ]},
    { name: 'targetDepartment', type: 'relationship', relationTo: 'departments', label: 'Target Department' },
    { name: 'targetService', type: 'relationship', relationTo: 'services', label: 'Target Service' },
    { name: 'targetFacility', type: 'relationship', relationTo: 'facilities', label: 'Target Facility' },
    { name: 'isActive', type: 'checkbox', label: 'Active', defaultValue: true },
  ],
}
