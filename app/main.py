from fastapi import FastAPI
from app.routers import user, groups, tasks, avail
from fastapi.middleware.cors import CORSMiddleware

# if __name__ == '__main__':
print("Hello from app!")
app = FastAPI()


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(user.router)

app.include_router(groups.router)

app.include_router(tasks.router)

app.include_router(avail.router)


