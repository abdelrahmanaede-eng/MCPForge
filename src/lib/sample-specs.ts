export interface SampleSpecPreset {
  id: string;
  label: string;
  category: string;
  description: string;
  format: 'json' | 'yaml';
  content: string;
}

export const SAMPLE_SPECS: SampleSpecPreset[] = [
  {
    id: 'erp-orders',
    label: 'Commerce ERP API',
    category: 'ERP & Orders',
    description: 'Customers, orders, invoices, account balance, and inventory adjustments.',
    format: 'json',
    content: JSON.stringify(
      {
        openapi: '3.0.3',
        info: {
          title: 'Northwind ERP Commerce API',
          description:
            'REST API for customer accounts, sales orders, invoices, balances, and catalog inventory.',
          version: '2.1.0',
        },
        servers: [{ url: 'https://api.northwind-erp.example.com/v2' }],
        security: [{ bearerAuth: [] }],
        components: {
          securitySchemes: {
            bearerAuth: {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT',
            },
          },
          schemas: {
            Customer: {
              type: 'object',
              properties: {
                id: { type: 'string', description: 'Unique customer ID' },
                name: { type: 'string', description: 'Legal company or customer name' },
                email: { type: 'string', description: 'Primary contact email' },
                tier: { type: 'string', enum: ['standard', 'enterprise'] },
              },
              required: ['id', 'name'],
            },
            CreateOrderInput: {
              type: 'object',
              properties: {
                customer_id: { type: 'string', description: 'Target customer ID' },
                currency: { type: 'string', default: 'USD' },
                sku: { type: 'string', description: 'Product SKU' },
                quantity: { type: 'integer', description: 'Unit quantity to order' },
                notes: { type: 'string', description: 'Optional delivery note' },
              },
              required: ['customer_id', 'sku', 'quantity'],
            },
          },
        },
        paths: {
          '/customers': {
            get: {
              operationId: 'listCustomers',
              summary: 'List customers',
              description: 'Returns a paginated directory of active customer accounts.',
              tags: ['Customers'],
              parameters: [
                { name: 'page', in: 'query', schema: { type: 'integer', default: 1 }, description: 'Page number' },
                { name: 'page_size', in: 'query', schema: { type: 'integer', default: 25 }, description: 'Items per page' },
                { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Filter by customer name or email' },
              ],
              responses: {
                '200': { description: 'Paginated list of customers' },
              },
            },
          },
          '/customers/{id}': {
            get: {
              operationId: 'getCustomerById',
              summary: 'Get customer details',
              description: 'Fetch full profile, contact metadata, and account status for a customer.',
              tags: ['Customers'],
              parameters: [
                { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'Customer ID' },
              ],
              responses: {
                '200': {
                  description: 'Customer profile',
                  content: { 'application/json': { schema: { $ref: '#/components/schemas/Customer' } } },
                },
              },
            },
          },
          '/orders': {
            get: {
              operationId: 'listOrdersByCustomer',
              summary: 'List sales orders',
              description: 'Retrieve sales orders optionally filtered by customer ID and status.',
              tags: ['Orders'],
              parameters: [
                { name: 'customer_id', in: 'query', schema: { type: 'string' }, description: 'Filter by customer ID' },
                { name: 'status', in: 'query', schema: { type: 'string', enum: ['pending', 'shipped', 'delivered', 'cancelled'] }, description: 'Order status' },
                { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
                { name: 'offset', in: 'query', schema: { type: 'integer', default: 0 } },
              ],
              responses: { '200': { description: 'Order list' } },
            },
            post: {
              operationId: 'createSalesOrder',
              summary: 'Create a sales order',
              description: 'Submits a new sales order and reserves inventory for the requested SKU.',
              tags: ['Orders'],
              requestBody: {
                required: true,
                content: {
                  'application/json': { schema: { $ref: '#/components/schemas/CreateOrderInput' } },
                },
              },
              responses: { '201': { description: 'Order created' } },
            },
          },
          '/orders/{order_id}': {
            delete: {
              operationId: 'deleteOrder',
              summary: 'Cancel and delete an order',
              description: 'Permanently deletes an unfulfilled sales order record. Irreversible action.',
              tags: ['Orders'],
              parameters: [
                { name: 'order_id', in: 'path', required: true, schema: { type: 'string' }, description: 'Sales order ID' },
              ],
              responses: { '204': { description: 'Deleted' } },
            },
          },
          '/invoices': {
            get: {
              operationId: 'listInvoices',
              summary: 'List customer invoices',
              description: 'Returns issued invoices, due dates, and payment states.',
              tags: ['Finance'],
              parameters: [
                { name: 'customer_id', in: 'query', schema: { type: 'string' }, description: 'Customer ID filter' },
                { name: 'unpaid_only', in: 'query', schema: { type: 'boolean', default: false }, description: 'Only return unpaid invoices' },
              ],
              responses: { '200': { description: 'Invoice list' } },
            },
          },
          '/accounts/balance': {
            get: {
              operationId: 'getAccountBalance',
              summary: 'Get account balance',
              description: 'Checks current credit limit, open balance, and overdue amount for a customer.',
              tags: ['Finance'],
              parameters: [
                { name: 'customer_id', in: 'query', required: true, schema: { type: 'string' }, description: 'Customer ID' },
              ],
              responses: { '200': { description: 'Account balance snapshot' } },
            },
          },
          '/inventory/sync': {
            get: {
              operationId: 'syncInventoryCache',
              summary: 'Trigger inventory sync',
              description: 'Triggers a background warehouse stock sync job.',
              tags: ['Inventory'],
              responses: { '202': { description: 'Sync queued' } },
            },
          },
        },
      },
      null,
      2
    ),
  },
  {
    id: 'hr-people',
    label: 'HR Directory & Leave API',
    category: 'HR Systems',
    description: 'Employees, departments, leave balances, and time-off approval actions.',
    format: 'yaml',
    content: `openapi: 3.0.3
info:
  title: PeopleOps HR API
  version: 1.4.0
  description: Internal HR directory, leave tracking, and employee onboarding endpoints.
servers:
  - url: https://hr.example.com/api/v1
security:
  - apiKeyHeader: []
components:
  securitySchemes:
    apiKeyHeader:
      type: apiKey
      in: header
      name: X-API-Key
paths:
  /employees:
    get:
      summary: Search employees
      description: List employees by department, title, or active status.
      tags: [Employees]
      parameters:
        - name: department
          in: query
          schema:
            type: string
          description: Department slug
        - name: cursor
          in: query
          schema:
            type: string
          description: Pagination cursor
      responses:
        '200':
          description: Employee directory page
  /employees/{employee_id}/leave-balance:
    get:
      operationId: getLeaveBalance
      summary: Get leave balance
      description: Retrieve remaining PTO, sick leave, and carryover days.
      tags: [Leave]
      parameters:
        - name: employee_id
          in: path
          required: true
          schema:
            type: string
      responses:
        '200':
          description: Leave balance details
  /leave-requests:
    post:
      operationId: createLeaveRequest
      summary: Submit leave request
      description: Creates a pending time-off request awaiting manager approval.
      tags: [Leave]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [employee_id, start_date, end_date, leave_type]
              properties:
                employee_id:
                  type: string
                start_date:
                  type: string
                end_date:
                  type: string
                leave_type:
                  type: string
                  enum: [pto, sick, unpaid]
                note:
                  type: string
      responses:
        '201':
          description: Leave request created
  /employees/{employee_id}:
    patch:
      operationId: updateEmployeeProfile
      summary: Update employee profile
      description: Modify employee job title, phone number, or manager ID.
      tags: [Employees]
      parameters:
        - name: employee_id
          in: path
          required: true
          schema:
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                title:
                  type: string
                phone:
                  type: string
                manager_id:
                  type: string
      responses:
        '200':
          description: Updated employee
    delete:
      operationId: terminateEmployee
      summary: Deactivate and remove employee record
      description: Permanently terminates employee access and removes active assignment.
      tags: [Employees]
      parameters:
        - name: employee_id
          in: path
          required: true
          schema:
            type: string
      responses:
        '204':
          description: Removed
`,
  },
];
