import requests
import json
import logging
from models import SyncConfig, FinancialData

logger = logging.getLogger(__name__)

class FeishuClient:
    def __init__(self, config: SyncConfig):
        self.app_id = config.app_id
        self.app_secret = config.app_secret
        self.base_id = config.base_id
        self.table_id = config.table_id
        self.token = None
        
    def _get_tenant_access_token(self):
        url = "https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal"
        headers = {"Content-Type": "application/json; charset=utf-8"}
        data = {
            "app_id": self.app_id,
            "app_secret": self.app_secret
        }
        response = requests.post(url, headers=headers, json=data)
        if response.status_code == 200:
            resp_json = response.json()
            if resp_json.get("code") == 0:
                self.token = resp_json.get("tenant_access_token")
                return self.token
            else:
                logger.error(f"Feishu Auth Error: {resp_json}")
                raise Exception(f"Feishu Auth Failed: {resp_json.get('msg')}")
        else:
            raise Exception(f"Feishu Auth HTTP Error: {response.status_code}")

    def sync_data(self, data: FinancialData):
        if not self.token:
            self._get_tenant_access_token()
            
        url = f"https://open.feishu.cn/open-apis/bitable/v1/apps/{self.base_id}/tables/{self.table_id}/records"
        headers = {
            "Authorization": "Bearer " + self.token,
            "Content-Type": "application/json; charset=utf-8"
        }
        
        # Flatten data for the table
        # Assuming table fields match data keys + period + currency
        fields = {
            "Period": data.period,
            "Currency": data.currency,
            **data.data
        }
        
        payload = {"fields": fields}
        
        response = requests.post(url, headers=headers, json=payload)
        if response.status_code == 200:
            return response.json()
        else:
            logger.error(f"Feishu Sync Error: {response.text}")
            raise Exception(f"Sync Failed: {response.text}")

async def sync_to_feishu(config: SyncConfig, data: FinancialData):
    client = FeishuClient(config)
    return client.sync_data(data)
