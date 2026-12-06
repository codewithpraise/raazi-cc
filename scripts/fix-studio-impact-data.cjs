const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function fix() {
  const res = await pool.query(`SELECT key, data FROM payload_kv WHERE key = 'website_content_studio_data'`);
  if (res.rows.length > 0) {
    const data = res.rows[0].data;
    data.metric1Value = '90,027';
    data.metric1LabelEn = 'Safe deliveries';
    data.metric1LabelUr = 'محفوظ ولادتیں';
    data.metric1DescEn = 'Total safe deliveries conducted by consultant obstetricians since inception with zero financial barriers.';

    data.metric2Value = '11,838.5M';
    data.metric2LabelEn = 'Subsidy';
    data.metric2LabelUr = 'سبسڈی';
    data.metric2DescEn = 'Cost-difference subsidy provided to patients compared to commercial private healthcare tariffs.';

    data.metric3Value = '702,690';
    data.metric3LabelEn = 'Annual clinical services';
    data.metric3LabelUr = 'سالانہ طبی خدمات';
    data.metric3DescEn = 'Medical consultations, surgeries, diagnostic tests, and emergency interventions in 2024-2025.';

    data.metric4Value = '43,580';
    data.metric4LabelEn = 'Monthly Consultations';
    data.metric4LabelUr = 'ماہانہ او پی ڈی معائنے';
    data.metric4DescEn = 'Specialist consultations conducted across clinical departments and specialized OPD suites';

    data.metric5Value = '20,514+ / mo';
    data.metric5LabelEn = 'Diagnostic Lab Tests / Month';
    data.metric5LabelUr = 'ماہانہ لیبارٹری ٹیسٹ';

    data.metric6Value = '9,743+';
    data.metric6LabelEn = 'Ultrasound & X-Ray / Month';
    data.metric6LabelUr = 'ماہانہ الٹراساؤنڈ و ایکسرے';

    data.metric7Value = '17,017 Patients';
    data.metric7LabelEn = 'PWF Free / Subsidized Patients';
    data.metric7LabelUr = 'مفت یا رعایتی علاج کے مستحقین';

    data.metric8Value = '30.9M PKR';
    data.metric8LabelEn = 'Patient Welfare Direct Subsidy';
    data.metric8LabelUr = 'براہ راست مریض ویلفیئر اخراجات';

    await pool.query(
      `UPDATE payload_kv SET data = $1 WHERE key = 'website_content_studio_data'`,
      [data]
    );
    console.log('Successfully updated payload_kv website_content_studio_data with authentic original metrics');
  } else {
    console.log('No website_content_studio_data row found');
  }
  await pool.end();
}

fix();
