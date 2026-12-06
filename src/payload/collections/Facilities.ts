import type { CollectionConfig } from 'payload'
import { verificationFields, slugField } from './shared/fields'
import { revalidateCollection } from '../hooks/revalidation'
import { canReadPublishedOrStaff, isContentAdminOrAbove, isSuperAdmin } from '../access/roles'

export const Facilities: CollectionConfig = {
  slug: 'facilities',
  labels: { singular: 'Facility', plural: 'Facilities' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'facilityType', 'verificationStatus', 'isActive'],
    group: 'Locations',
    description: 'Raazi hospital facilities — main hospital, children\'s hospital, medical centres.',
  },
  access: {
    read: canReadPublishedOrStaff,
    create: isContentAdminOrAbove,
    update: isContentAdminOrAbove,
    delete: isSuperAdmin,
  },
  versions: { drafts: true },
  hooks: revalidateCollection((doc) => ['/locations', `/locations/${doc.slug}`, '/'], 'facilities'),
  fields: [
    // Core identity
    {
      name: 'name',
      type: 'text',
      label: 'Official Facility Name (English)',
      required: true,
    },
    {
      name: 'nameUrdu',
      type: 'text',
      label: 'Official Facility Name (اردو)',
    },
    {
      name: 'shortName',
      type: 'text',
      label: 'Short Name',
      admin: { description: 'e.g. "Main Hospital", "Children\'s Hospital"' },
    },
    slugField('name'),
    {
      name: 'facilityType',
      type: 'select',
      label: 'Facility Type',
      required: true,
      options: [
        { label: 'Main Hospital', value: 'main_hospital' },
        { label: "Children's Hospital", value: 'childrens_hospital' },
        { label: 'Medical Centre', value: 'medical_centre' },
        { label: 'Diagnostic Centre', value: 'diagnostic_centre' },
        { label: 'Clinic', value: 'clinic' },
        { label: 'Outreach', value: 'outreach' },
      ],
    },
    {
      name: 'isActive',
      type: 'checkbox',
      label: 'Active / Publicly Visible',
      defaultValue: false,
      admin: { description: 'Only tick once all information is verified and approved.' },
    },

    // Contact
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Contact & Address',
          fields: [
            {
              name: 'address',
              type: 'group',
              label: 'Address',
              fields: [
                { name: 'line1', type: 'text', label: 'Address Line 1' },
                { name: 'line1Urdu', type: 'text', label: 'Address Line 1 (اردو)' },
                { name: 'city', type: 'text', label: 'City', defaultValue: 'Rawalpindi' },
                { name: 'province', type: 'text', label: 'Province', defaultValue: 'Punjab' },
                { name: 'postalCode', type: 'text', label: 'Postal Code' },
                { name: 'country', type: 'text', label: 'Country', defaultValue: 'Pakistan' },
                { name: 'addressVerified', type: 'checkbox', label: 'Address verified by hospital', defaultValue: false },
              ],
            },
            {
              name: 'gps',
              type: 'group',
              label: 'GPS Coordinates',
              fields: [
                { name: 'lat', type: 'number', label: 'Latitude', admin: { step: 0.000001 } },
                { name: 'lng', type: 'number', label: 'Longitude', admin: { step: 0.000001 } },
                { name: 'googleMapsUrl', type: 'text', label: 'Google Maps URL' },
                { name: 'gpsVerified', type: 'checkbox', label: 'GPS verified', defaultValue: false },
              ],
            },
            {
              name: 'phones',
              type: 'array',
              label: 'Phone Numbers',
              fields: [
                { name: 'number', type: 'text', label: 'Number', required: true },
                { name: 'type', type: 'select', label: 'Type', options: [
                  { label: 'Main', value: 'main' },
                  { label: 'Emergency', value: 'emergency' },
                  { label: 'OPD', value: 'opd' },
                  { label: 'Admin', value: 'admin' },
                  { label: 'WhatsApp', value: 'whatsapp' },
                ]},
                { name: 'label', type: 'text', label: 'Display Label' },
                { name: 'verified', type: 'checkbox', label: 'Verified', defaultValue: false },
              ],
            },
            {
              name: 'emails',
              type: 'array',
              label: 'Email Addresses',
              fields: [
                { name: 'address', type: 'email', label: 'Email Address', required: true },
                { name: 'type', type: 'select', label: 'Type', options: [
                  { label: 'General', value: 'general' },
                  { label: 'Appointments', value: 'appointments' },
                  { label: 'Admin', value: 'admin' },
                ]},
                { name: 'verified', type: 'checkbox', label: 'Verified', defaultValue: false },
              ],
            },
          ],
        },
        {
          label: 'Operating Hours',
          fields: [
            {
              name: 'hours',
              type: 'group',
              label: 'Operating Hours',
              fields: [
                { name: 'isOpen24Hours', type: 'checkbox', label: 'Open 24 hours', defaultValue: false },
                { name: 'opdHours', type: 'text', label: 'OPD Hours', admin: { description: 'e.g. Mon–Sat 8:00 AM – 10:00 PM' } },
                { name: 'opdHoursUrdu', type: 'text', label: 'OPD Hours (اردو)' },
                { name: 'emergencyHours', type: 'text', label: 'Emergency Hours', defaultValue: '24/7' },
                { name: 'visitingHours', type: 'text', label: 'Patient Visiting Hours' },
                { name: 'visitingHoursUrdu', type: 'text', label: 'Patient Visiting Hours (اردو)' },
                { name: 'holidayNote', type: 'textarea', label: 'Holiday/Special Hours Note' },
              ],
            },
          ],
        },
        {
          label: 'Facilities & Access',
          fields: [
            {
              name: 'accessibility',
              type: 'group',
              label: 'Accessibility',
              fields: [
                { name: 'wheelchairAccess', type: 'checkbox', label: 'Wheelchair accessible', defaultValue: false },
                { name: 'accessibleParking', type: 'checkbox', label: 'Accessible parking', defaultValue: false },
                { name: 'accessibleEntrance', type: 'text', label: 'Accessible entrance description' },
                { name: 'lift', type: 'checkbox', label: 'Lift available', defaultValue: false },
              ],
            },
            {
              name: 'amenities',
              type: 'group',
              label: 'On-site Amenities',
              fields: [
                { name: 'pharmacy', type: 'checkbox', label: 'Pharmacy' },
                { name: 'laboratory', type: 'checkbox', label: 'Laboratory' },
                { name: 'radiology', type: 'checkbox', label: 'Radiology / Imaging' },
                { name: 'cafeteria', type: 'checkbox', label: 'Cafeteria' },
                { name: 'parking', type: 'checkbox', label: 'Parking' },
                { name: 'prayerRoom', type: 'checkbox', label: 'Prayer Room' },
              ],
            },
          ],
        },
        {
          label: 'Media',
          fields: [
            {
              name: 'heroImage',
              type: 'upload',
              relationTo: 'media',
              label: 'Facility Hero Image',
            },
            {
              name: 'images',
              type: 'array',
              label: 'Additional Images',
              fields: [
                { name: 'image', type: 'upload', relationTo: 'media', required: true },
                { name: 'caption', type: 'text', label: 'Caption' },
              ],
            },
          ],
        },
        {
          label: 'Description',
          fields: [
            {
              name: 'shortDescription',
              type: 'textarea',
              label: 'Short Description (English)',
            },
            {
              name: 'shortDescriptionUrdu',
              type: 'textarea',
              label: 'Short Description (اردو)',
            },
            {
              name: 'description',
              type: 'richText',
              label: 'Full Description (English)',
            },
          ],
        },
      ],
    },

    // Verification metadata
    ...verificationFields,
  ],
}
