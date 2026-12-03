from pydantic import BaseModel


class Settings(BaseModel):
    app_name: str = "SELLA AI Fashion Store"
    environment: str = "development"
    demo_mode: bool = True


settings = Settings()
