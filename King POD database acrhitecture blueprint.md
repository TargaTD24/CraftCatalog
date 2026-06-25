

# **KingPOD Database Architecture Blueprint**

**System Class:** Multi-Tenant Headless E-Commerce & Logistical Routing Engine  
**Target Environment:** PostgreSQL / Supabase (Relational)

## **1\. Master Tenant Table**

This table defines who owns the data slice. It stores corporate identities and the API credentials for their specific contract printer networks.

### **Table: tenants**

SQL  
CREATE TABLE tenants (  
    id VARCHAR(50) PRIMARY KEY,                  \-- e.g., 'tenant-01-uncharted-stitch'  
    company\_name VARCHAR(100) NOT NULL,          \-- e.g., 'Uncharted Stitch'  
    status VARCHAR(20) DEFAULT 'active',         \-- active, suspended, maintenance  
    created\_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT\_TIMESTAMP,  
      
    \-- Encrypted Vault Strings for Factory API Routing  
    factory\_provider VARCHAR(50) DEFAULT 'scalable\_press', \-- scalable\_press, gooten, kornit\_x  
    factory\_api\_key\_encrypted TEXT,  
    factory\_environment VARCHAR(20) DEFAULT 'sandbox'      \-- sandbox, production  
);

## **2\. Headless Product & Blueprint Tables**

This separates what the public sees on the storefront from the rigid engineering specs required by the industrial printing machines.

### **Table: products**

The core catalog item definition.

SQL  
CREATE TABLE products (  
    id VARCHAR(50) PRIMARY KEY,                  \-- e.g., 'prod\_001\_carbon\_matrix'  
    tenant\_id VARCHAR(50) REFERENCES tenants(id) ON DELETE CASCADE,  
    collection\_name VARCHAR(50) NOT NULL,        \-- e.g., 'Industrial Elements'  
    status VARCHAR(20) DEFAULT 'active',         \-- active, draft, archived  
    title VARCHAR(150) NOT NULL,                 \-- Public marketing title  
    description TEXT,                            \-- Public item copy  
    retail\_price NUMERIC(10, 2) NOT NULL,        \-- e.g., 34.99  
    mockup\_urls TEXT\[\],                          \-- Array of public-facing asset URLs  
    created\_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT\_TIMESTAMP  
);

### **Table: product\_factory\_specs**

The manufacturing instructions linked 1:1 to the product.

SQL  
CREATE TABLE product\_factory\_specs (  
    product\_id VARCHAR(50) PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,  
    tenant\_id VARCHAR(50) REFERENCES tenants(id) ON DELETE CASCADE,  
    blank\_garment\_brand VARCHAR(50) NOT NULL,    \-- e.g., 'Next Level 3600'  
    blank\_garment\_color VARCHAR(30) NOT NULL,    \-- e.g., 'Matte Black'  
    s3\_asset\_uri TEXT NOT NULL,                  \-- e.g., 's3://podking-vault/designs/carbon.png'  
    print\_placement VARCHAR(30) DEFAULT 'front\_chest\_center',  
    print\_width\_inches NUMERIC(4, 2) NOT NULL,   \-- e.g., 12.00  
    print\_height\_inches NUMERIC(4, 2) NOT NULL   \-- e.g., 14.50  
);

### **Table: product\_variants**

Manages sizing mapping and direct supplier SKUs.

SQL  
CREATE TABLE product\_variants (  
    sku VARCHAR(50) PRIMARY KEY,                 \-- e.g., 'NL3600-BLK-M'  
    product\_id VARCHAR(50) REFERENCES products(id) ON DELETE CASCADE,  
    tenant\_id VARCHAR(50) REFERENCES tenants(id) ON DELETE CASCADE,  
    size\_dimension VARCHAR(10) NOT NULL,         \-- S, M, L, XL, 2XL  
    supplier\_item\_id VARCHAR(50),                \-- Internal stock SKU for the factory warehouse  
    is\_active BOOLEAN DEFAULT TRUE  
);

## **3\. Order & Fulfillment Lifecycle Tables**

Tracks captured customer capital and updates asynchronous tracking payloads from the factory floor.

### **Table: orders**

SQL  
CREATE TABLE orders (  
    id VARCHAR(50) PRIMARY KEY,                  \-- Your internal order ID  
    tenant\_id VARCHAR(50) REFERENCES tenants(id) ON DELETE CASCADE,  
    external\_store\_id VARCHAR(50),               \-- Source transaction reference number  
    customer\_name VARCHAR(100) NOT NULL,  
    email VARCHAR(100) NOT NULL,  
    address\_line1 VARCHAR(150) NOT NULL,  
    address\_line2 VARCHAR(150),  
    city VARCHAR(50) NOT NULL,  
    state VARCHAR(50) NOT NULL,  
    zip\_code VARCHAR(20) NOT NULL,  
    total\_amount NUMERIC(10, 2) NOT NULL,  
    order\_status VARCHAR(30) DEFAULT 'pending',  \-- pending, routed\_to\_factory, printing, shipped, exception  
    created\_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT\_TIMESTAMP  
);

### **Table: order\_fulfillment\_tracking**

Monitors the asynchronous lifecycle metrics passed back by vendor webhooks.

SQL  
CREATE TABLE order\_fulfillment\_tracking (  
    id BIGSERIAL PRIMARY KEY,  
    order\_id VARCHAR(50) REFERENCES orders(id) ON DELETE CASCADE,  
    tenant\_id VARCHAR(50) REFERENCES tenants(id) ON DELETE CASCADE,  
    factory\_job\_id VARCHAR(100),                 \-- The tracking reference inside the printer's system  
    shipping\_carrier VARCHAR(50),                \-- e.g., 'USPS', 'FedEx'  
    tracking\_number VARCHAR(100),  
    estimated\_delivery TIMESTAMP WITH TIME ZONE,  
    last\_webhook\_payload JSONB,                  \-- Stores raw response for developer debugging logs  
    updated\_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT\_TIMESTAMP  
);  
