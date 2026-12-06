'use client'

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react'

interface HomeDoctorFilterState {
  searchQuery: string
  selectedSpecialty: string
  isFilterActive: boolean
  setFilter: (query: string, specialty: string) => void
  clearFilter: () => void
}

const HomeDoctorFilterContext = createContext<HomeDoctorFilterState>({
  searchQuery: '',
  selectedSpecialty: '',
  isFilterActive: false,
  setFilter: () => {},
  clearFilter: () => {},
})

export function HomeDoctorFilterProvider({ children }: { children: React.ReactNode }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSpecialty, setSelectedSpecialty] = useState('')

  const isFilterActive = Boolean(searchQuery.trim() || selectedSpecialty.trim())

  const setFilter = useCallback((query: string, specialty: string) => {
    setSearchQuery(query)
    setSelectedSpecialty(specialty)
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        const el = document.getElementById('homepage-consultants')
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      }, 60)
    }
  }, [])

  const clearFilter = useCallback(() => {
    setSearchQuery('')
    setSelectedSpecialty('')
  }, [])

  const value = useMemo(() => ({
    searchQuery,
    selectedSpecialty,
    isFilterActive,
    setFilter,
    clearFilter,
  }), [searchQuery, selectedSpecialty, isFilterActive, setFilter, clearFilter])

  return (
    <HomeDoctorFilterContext.Provider value={value}>
      {children}
    </HomeDoctorFilterContext.Provider>
  )
}

export function useHomeDoctorFilter() {
  return useContext(HomeDoctorFilterContext)
}
