export function postgresSQL(sql){
 if(sql.startsWith('UPDATE leads SET owner_id=?,data=json_set('))return "UPDATE leads SET owner_id=$1,data=(data::jsonb || jsonb_build_object('ownerId',$3::text,'owner',$4::text,'history',coalesce(data::jsonb->'history','[]'::jsonb)||jsonb_build_array($2::jsonb)))::text,version=version+1,updated_at=$5 WHERE id=$6";
 let ignore=false;if(sql.startsWith('INSERT OR IGNORE ')){sql=sql.replace('INSERT OR IGNORE ','INSERT ');ignore=true}
 sql=sql.replace(/json_extract\(data,'\$\.([A-Za-z]+)'\)/g,"(data::jsonb->>'$1')");
 let out='',quoted=false,n=0;for(let i=0;i<sql.length;i++){const c=sql[i];if(c==="'"){out+=c;if(quoted&&sql[i+1]==="'"){out+=sql[++i]}else quoted=!quoted}else out+=c==='?'&&!quoted?'$'+(++n):c}
 return out+(ignore?' ON CONFLICT DO NOTHING':'');
}
export function database(pool){function statement(sql){const pgSQL=postgresSQL(sql);let values=[];return {bind(...args){values=args;return this},async first(){return (await pool.query(pgSQL,values)).rows[0]||null},async all(){return {results:(await pool.query(pgSQL,values)).rows}},async run(){return {meta:{changes:(await pool.query(pgSQL,values)).rowCount}}},sql:pgSQL,get values(){return values}}}return {prepare:statement,async batch(statements){const client=await pool.connect();try{await client.query('BEGIN');const r=[];for(const s of statements)r.push({meta:{changes:(await client.query(s.sql,s.values)).rowCount}});await client.query('COMMIT');return r}catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}}}}
