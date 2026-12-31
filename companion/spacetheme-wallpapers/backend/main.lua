local millennium = require('millennium')
local json = require('json')
local ffi = require('ffi')
ffi.cdef [[
typedef struct { uint32_t cb; void *reserved; void *desktop; void *title; uint32_t x,y,w,h,cx,cy,fill,flags; uint16_t show,extra; void *extraPtr; void *stdIn,*stdOut,*stdErr; } STWP_STARTUPINFO;
typedef struct { void *process; void *thread; uint32_t processId,threadId; } STWP_PROCESSINFO;
int MultiByteToWideChar(uint32_t,uint32_t,const char*,int,uint16_t*,int);
int CreateProcessW(const uint16_t*,uint16_t*,void*,void*,int,uint32_t,void*,const uint16_t*,STWP_STARTUPINFO*,STWP_PROCESSINFO*);
int CloseHandle(void*);
void *OpenProcess(uint32_t,int,uint32_t);
int GetExitCodeProcess(void*,uint32_t*);
uint64_t GetTickCount64(void);
]]
local kernel = ffi.load('kernel32')
local source = debug.getinfo(1,'S').source:gsub('^@','')
local backend = source:match('^(.*)[/\\][^/\\]+$')
local statePath = millennium.steam_path() .. '\\millennium\\data\\spacetheme-wallpapers\\connection.json'
local function wide(text)
    local n=kernel.MultiByteToWideChar(65001,0,text,-1,nil,0)
    local out=ffi.new('uint16_t[?]',n)
    kernel.MultiByteToWideChar(65001,0,text,-1,out,n)
    return out
end
local function readState()
    local file=io.open(statePath,'rb');if not file then return nil end
    local text=file:read('*a');file:close();return text
end
local launched=false
local launchedAt=0
local function alive(text)
    if not text then return false end
    local ok,state=pcall(json.decode,text)
    if not ok or type(state)~='table' or state.service~='spacetheme-wallpapers' or type(state.pid)~='number' then return false end
    local handle=kernel.OpenProcess(0x1000,0,state.pid)
    if handle==nil then return false end
    local code=ffi.new('uint32_t[1]')
    local running=kernel.GetExitCodeProcess(handle,code)~=0 and code[0]==259
    kernel.CloseHandle(handle);return running
end
function Status(args)
    if type(args)=='string' then local ok,value=pcall(json.decode,args);if ok then args=value end end
    local retry=args==true or (type(args)=='table' and args.retry==true)
    local current=readState()
    if not retry and alive(current) then return current end
    if retry or tonumber(kernel.GetTickCount64())-launchedAt>10000 then launched=false end
    if not launched then
        local cmd='powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File "'..backend..'\\service.ps1"'
        local si=ffi.new('STWP_STARTUPINFO');si.cb=ffi.sizeof(si)
        local pi=ffi.new('STWP_PROCESSINFO')
        if kernel.CreateProcessW(nil,wide(cmd),nil,nil,0,0x08000000,nil,nil,si,pi)==0 then return json.encode({error='无法启动本地背景服务'}) end
        kernel.CloseHandle(pi.thread);kernel.CloseHandle(pi.process);launched=true;launchedAt=tonumber(kernel.GetTickCount64())
    end
    return json.encode({starting=true})
end
return {on_load=function() millennium.ready() end,on_unload=function() end,on_frontend_loaded=function() end}
