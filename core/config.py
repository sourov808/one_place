import os
import tomllib
from dataclasses import dataclass


class ConfigError(Exception):
    pass


@dataclass
class RoleModel:
    provider: str
    model: str
    base_url: str
    api_key: str


@dataclass
class Config:
    active_service: str
    enabled_services: list[str]
    providers: dict
    roles: dict
    services: dict

    def role(self, name: str) -> RoleModel:
        if name not in self.roles:
            raise ConfigError(f"unknown role: {name}")
        r = self.roles[name]
        prov_name = r["provider"]
        if prov_name not in self.providers:
            raise ConfigError(f"unknown provider: {prov_name}")
        prov = self.providers[prov_name]
        env_var = prov["api_key_env"]
        api_key = os.environ.get(env_var)
        if not api_key:
            raise ConfigError(f"missing env var {env_var} for provider {prov_name}")
        return RoleModel(prov_name, r["model"], prov["base_url"], api_key)


def load_config(path: str = "config.toml") -> Config:
    with open(path, "rb") as f:
        data = tomllib.load(f)
    return Config(
        active_service=data["active_service"],
        enabled_services=data["enabled_services"],
        providers=data.get("providers", {}),
        roles=data.get("roles", {}),
        services=data.get("services", {}),
    )
