import axios from 'axios';
import { FieldMapping, MappingSchemaResponse, SupplierConfig } from '../types/supplier.types';

const api = axios.create({
  baseURL: 'https://localhost:44366/api'
});

export const supplierService = {
  createSupplier: async (payload: SupplierConfig) => {
    const response = await api.post('/suppliers', payload);
    return response.data;
  },
  getMappingSchema: async (supplierCode: string): Promise<MappingSchemaResponse> => {
    const response = await api.get(`/suppliers/${supplierCode}/mapping-schema`);
    return response.data;
  },
  saveMappings: async (supplierCode: string, payload: FieldMapping[]) => {
    const response = await api.post(`/suppliers/${supplierCode}/mappings`, payload);
    return response.data;
  }
};
