import type { CollectionConfig } from 'payload'
import { verificationFields, slugField } from './shared/fields'
import { revalidateCollection } from '../hooks/revalidation'
import { canReadPublishedOrStaff, isEditorOrAbove, isSuperAdmin } from '../access/roles'

export const Doctors: CollectionConfig = {
  slug: 'doctors',
  labels: { singular: 'Doctor', plural: 'Doctors' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'specialty', 'department', 'isActive', 'verificationStatus'],
    group: 'Medical Staff',
    description: 'All Raazi doctors and consultants. Only publish records verified by the hospital.',
  },
  access: {
    read: canReadPublishedOrStaff,
    create: isEditorOrAbove,
    update: isEditorOrAbove,
    delete: isSuperAdmin,
  },
  versions: { drafts: true },
  hooks: {
    ...revalidateCollection((doc) => ['/doctors', `/doctors/${doc.slug}`, '/'], 'doctors'),
    afterRead: [
      ({ doc, req }) => {
        if (!req?.user && doc && typeof doc.name === 'object' && doc.name !== null) {
          doc.name = doc.name.en || doc.name.ur || doc.slug || 'Doctor'
        }
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      label: 'Full Name',
      required: true,
      localized: true,
    },
    {
      name: 'title',
      type: 'select',
      label: 'Title',
      options: [
        { label: 'Dr.', value: 'Dr.' },
        { label: 'Prof. Dr.', value: 'Prof. Dr.' },
        { label: 'Assoc. Prof. Dr.', value: 'Assoc. Prof. Dr.' },
        { label: 'Asst. Prof. Dr.', value: 'Asst. Prof. Dr.' },
        { label: 'Mr.', value: 'Mr.' },
        { label: 'Ms.', value: 'Ms.' },
      ],
      defaultValue: 'Dr.',
    },
    slugField('name'),
    {
      name: 'isActive',
      type: 'checkbox',
      label: 'Active / Publicly Visible',
      defaultValue: false,
    },

    {
      type: 'tabs',
      tabs: [
        {
          label: 'Professional',
          fields: [
            {
              name: 'designation',
              type: 'text',
              label: 'Designation (English)',
              admin: { description: 'e.g. "Consultant Cardiologist", "Senior Medical Officer"' },
            },
            {
              name: 'designationUrdu',
              type: 'text',
              label: 'Designation (اردو)',
            },
            {
              name: 'specialty',
              type: 'relationship',
              relationTo: 'specialties',
              label: 'Primary Specialty',
              hasMany: false,
            },
            {
              name: 'subspecialties',
              type: 'array',
              label: 'Sub-specialties',
              fields: [
                { name: 'name', type: 'text', label: 'Sub-specialty', required: true },
              ],
            },
            {
              name: 'qualifications',
              type: 'array',
              label: 'Qualifications',
              admin: { description: 'e.g. MBBS, FCPS, MD. Only list verified qualifications.' },
              fields: [
                { name: 'degree', type: 'text', label: 'Degree / Certification', required: true },
                { name: 'institution', type: 'text', label: 'Awarding Institution' },
                { name: 'year', type: 'number', label: 'Year' },
              ],
            },
            {
              name: 'pmdc',
              type: 'text',
              label: 'PMDC Registration Number',
              admin: { description: 'Only display if hospital approves public display of PMDC numbers.' },
            },
            {
              name: 'showPmdc',
              type: 'checkbox',
              label: 'Show PMDC number publicly',
              defaultValue: false,
            },
          ],
        },
        {
          label: 'Departments & Location',
          fields: [
            {
              name: 'department',
              type: 'relationship',
              relationTo: 'departments',
              label: 'Primary Department',
            },
            {
              name: 'facility',
              type: 'relationship',
              relationTo: 'facilities',
              label: 'Primary Facility',
            },
            {
              name: 'clinicLocation',
              type: 'group',
              label: 'Clinic Location',
              fields: [
                { name: 'building', type: 'relationship', relationTo: 'buildings', label: 'Building' },
                { name: 'floor', type: 'relationship', relationTo: 'floors', label: 'Floor' },
                { name: 'room', type: 'relationship', relationTo: 'rooms', label: 'Room / Unit' },
                { name: 'locationNote', type: 'text', label: 'Location Note', admin: { description: 'e.g. "OPD Block, Room 14"' } },
              ],
            },
          ],
        },
        {
          label: 'OPD Schedule',
          fields: [
            {
              name: 'opdSchedule',
              type: 'array',
              label: 'OPD Schedule',
              admin: {
                description: 'Add schedule rows. This data must be verified by the hospital before publishing.',
              },
              fields: [
                {
                  name: 'days',
                  type: 'select',
                  hasMany: true,
                  label: 'Days',
                  options: [
                    { label: 'Monday', value: 'mon' },
                    { label: 'Tuesday', value: 'tue' },
                    { label: 'Wednesday', value: 'wed' },
                    { label: 'Thursday', value: 'thu' },
                    { label: 'Friday', value: 'fri' },
                    { label: 'Saturday', value: 'sat' },
                    { label: 'Sunday', value: 'sun' },
                  ],
                },
                { name: 'startTime', type: 'text', label: 'Start Time (e.g. 9:00 AM)' },
                { name: 'endTime', type: 'text', label: 'End Time (e.g. 1:00 PM)' },
                { name: 'scheduleNote', type: 'text', label: 'Note (e.g. "By appointment only")' },
                { name: 'scheduleVerified', type: 'checkbox', label: 'Schedule verified', defaultValue: false },
              ],
            },
            {
              name: 'appointmentNote',
              type: 'textarea',
              label: 'Appointment Information',
              localized: true,
              admin: {
                description: 'Shown to patients. e.g. "Call 051-... to book an appointment." Keep accurate.',
              },
            },
          ],
        },
        {
          label: 'Biography',
          fields: [
            {
              name: 'photo',
              type: 'upload',
              relationTo: 'media',
              label: 'Official Photograph',
              admin: { description: 'Must be an actual photograph of the doctor, approved for publication. Do NOT use stock images or AI-generated images.' },
            },
            {
              name: 'biography',
              type: 'richText',
              label: 'Biography (English)',
              localized: true,
            },
            {
              name: 'clinicalInterests',
              type: 'array',
              label: 'Clinical Interests / Conditions Treated',
              admin: { description: 'Only list conditions the hospital has approved for public display.' },
              fields: [
                { name: 'interest', type: 'text', label: 'Interest', required: true },
              ],
            },
            {
              name: 'languages',
              type: 'select',
              hasMany: true,
              label: 'Languages Spoken',
              options: [
                { label: 'Urdu', value: 'urdu' },
                { label: 'English', value: 'english' },
                { label: 'Punjabi', value: 'punjabi' },
                { label: 'Pashto', value: 'pashto' },
                { label: 'Arabic', value: 'arabic' },
              ],
            },
          ],
        },
        // Phase 2 fields — defined in schema now, inactive in frontend
        {
          label: 'Phase 2: Scheduling',
          fields: [
            {
              name: 'phase2SchedulingNote',
              type: 'text',
              admin: {
                readOnly: true,
                description:
                  'Scheduling/availability configuration will be implemented in Phase 2. The data model is ready.',
              },
            },
          ],
        },
      ],
    },

    {
      name: 'imageUrl',
      type: 'text',
      label: 'Portrait Photo URL',
      validate: () => true as const,
      admin: {
        description: 'Direct public URL or path for doctor portrait (e.g. /media/doctors/portraits/dr-usman-zafar.webp)',
      },
    },
    {
      name: 'cardImageUrl',
      type: 'text',
      label: 'Profile Card Image URL',
      validate: () => true as const,
      admin: {
        description: 'Official profile card certificate image shown in full modal when View Profile is tapped (e.g. /media/doctors/cards/dr-usman-zafar-card.jpg)',
      },
    },
    {
      name: 'statusTags',
      type: 'text',
      label: 'Status Tags (JSON or comma-separated)',
      admin: {
        description: 'Active public status indicators: on_leave, ot_day, revised_of, not_confirmed, call_before_visit, by_appointment',
      },
    },

    ...verificationFields,
  ],
}
